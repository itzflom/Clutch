const stage = $('stage');
const touchActions = $('touch-actions');
let touchMode = matchMedia('(pointer: coarse)').matches;
let touchActive = false;
let look = null;
let move = null;
let displayDensity = null;
let densityRequest = 0;
const actionPointers = new Map();
const valorantDegreesPerCount = 0.07;
const radiansPerDegree = Math.PI / 180;

function setting(key, value) {
  try {
    if (value !== undefined) localStorage.setItem('clutch.' + key, value);
    return localStorage.getItem('clutch.' + key);
  } catch {
    return null;
  }
}

for (const id of ['sens', 'pc-dpi']) {
  const field = $(id);
  const saved = Number(setting(id));
  if (saved >= Number(field.min) && saved <= Number(field.max)) field.value = saved;
  field.addEventListener('change', () => {
    if (!field.value || !field.validity.valid) field.value = setting(id) || field.defaultValue;
    setting(id, field.value);
  });
}
$('aim-assist').checked = setting('aim-assist') !== 'false';
$('aim-assist').addEventListener('change', () => setting('aim-assist', $('aim-assist').checked));

function densityKey() {
  return [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height), devicePixelRatio].join('-');
}

async function refreshDensity() {
  const request = ++densityRequest;
  const calibrated = Number(setting('density.' + densityKey()));
  const detected = touchMode && !calibrated ? await detectDisplayDensity() : null;
  if (request !== densityRequest) return;
  displayDensity = calibrated || detected;
  if (!touchMode) {
    $('density').textContent = 'Mouse input uses VALORANT’s 0.07° per count at sensitivity 1.';
    return;
  }
  $('density').textContent = displayDensity
    ? (calibrated ? 'Calibrated' : 'Detected') + ' display density: ' + Math.round(displayDensity * devicePixelRatio) + ' DPI.'
    : 'Display density is unavailable. Calibrate with a ruler to match your PC turning distance.';
  if (!displayDensity) $('ruler').hidden = false;
}

const updateLine = () => $('ruler-line').style.width = $('ruler-width').value + 'px';
$('ruler-width').addEventListener('input', updateLine);
$('calibrate').onclick = () => { $('ruler').hidden = !$('ruler').hidden; };
$('save-ruler').onclick = () => {
  setting('density.' + densityKey(), Number($('ruler-width').value) * 25.4 / 50);
  $('ruler').hidden = true;
  refreshDensity();
};
$('clear-ruler').onclick = () => refreshDensityAfterClear();
function refreshDensityAfterClear() {
  setting('density.' + densityKey(), '');
  refreshDensity();
}
updateLine();
addEventListener('resize', refreshDensity);

function setTouchMode(enabled) {
  touchMode = enabled;
  stage.classList.toggle('touch', enabled);
  $('touch-help').hidden = !enabled;
  $('mouse-help').hidden = enabled;
  refreshDensity();
}
setTouchMode(touchMode);

function playing() {
  return touchActive || document.pointerLockElement === c;
}

function radiansPerCount() {
  const sensitivity = $('sens');
  const value = sensitivity.value && sensitivity.validity.valid
    ? Number(sensitivity.value) : Number(sensitivity.defaultValue);
  return value * valorantDegreesPerCount * radiansPerDegree;
}

function turn(dx, dy, scale) {
  yaw += dx * scale;
  pitch = Math.max(-.95, Math.min(.95, pitch - dy * scale));
}

function touchScale() {
  const dpi = Number($('pc-dpi').value) || 800;
  const cssPixelsPerInch = (displayDensity || 160) * (window.visualViewport?.scale || 1);
  return radiansPerCount() * dpi / cssPixelsPerInch;
}

function aimSlowdown() {
  if (!$('aim-assist').checked || state.pause || state.over) return 1;
  const index = role === 'guest' ? 1 : 0;
  const me = state.p[index], target = state.p[1 - index];
  if (me.tool !== 1 || target.hp <= 0) return 1;
  const dx = target.x - me.x, dy = target.y - me.y;
  const distance = Math.hypot(dx, dy);
  const bearing = Math.atan2(dy, dx) - yaw;
  const horizontalError = Math.atan2(Math.sin(bearing), Math.cos(bearing));
  const verticalError = Math.atan2(eye(target) - eye(me), distance) - pitch;
  const error = Math.hypot(horizontalError, verticalError);
  return error < .14 && visible(me, target, distance) ? .55 + .45 * error / .14 : 1;
}

function enableAudio() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {}
}

function clearControls() {
  keys = {};
  fire = false;
  look = null;
  move = null;
  actionPointers.clear();
  touchActions.querySelector('[data-action="tool"]').setAttribute('aria-pressed', 'false');
}

c.addEventListener('pointerdown', async e => {
  enableAudio();
  if (e.pointerType === 'touch') {
    if (!touchMode) setTouchMode(true);
    touchActive = true;
    const bounds = c.getBoundingClientRect();
    const moving = e.clientX < bounds.left + bounds.width / 2;
    if ((moving && move) || (!moving && look)) return;
    c.setPointerCapture(e.pointerId);
    const contact = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (moving) move = contact;
    else look = contact;
    return;
  }

  if (e.button !== 0 || e.pointerType !== 'mouse') return;
  if (document.pointerLockElement === c) {
    fire = true;
    return;
  }
  if (touchMode) setTouchMode(false);
  touchActive = false;
  clearControls();
  try {
    await c.requestPointerLock({ unadjustedMovement: true });
  } catch {
    try { await c.requestPointerLock(); } catch {}
  }
});

c.addEventListener('pointermove', e => {
  if (e.pointerId === look?.id) {
    turn(e.clientX - look.x, e.clientY - look.y, touchScale() * aimSlowdown());
    look.x = e.clientX;
    look.y = e.clientY;
  }
  if (e.pointerId === move?.id) {
    const x = e.clientX - move.x, y = e.clientY - move.y;
    keys.a = x < -10;
    keys.d = x > 10;
    keys.w = y < -10;
    keys.s = y > 10;
  }
});

function releaseTouch(e) {
  if (e.pointerId === look?.id) look = null;
  if (e.pointerId === move?.id) {
    move = null;
    keys.w = keys.a = keys.s = keys.d = false;
  }
  const action = actionPointers.get(e.pointerId);
  if (!action) return;
  actionPointers.delete(e.pointerId);
  if ([...actionPointers.values()].includes(action)) return;
  if (action === 'fire') fire = false;
  else keys[action] = false;
}

touchActions.addEventListener('pointerdown', e => {
  const action = e.target.dataset.action;
  if (!action) return;
  e.preventDefault();
  enableAudio();
  touchActive = true;
  if (action === 'tool') {
    keys['3'] = !keys['3'];
    keys['1'] = !keys['3'];
    e.target.setAttribute('aria-pressed', String(keys['3']));
    return;
  }
  e.target.setPointerCapture(e.pointerId);
  actionPointers.set(e.pointerId, action);
  if (action === 'fire') fire = true;
  else keys[action] = true;
});

for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  stage.addEventListener(event, releaseTouch);
}

window.addEventListener('keydown', e => {
  if (document.pointerLockElement !== c) return;
  keys[e.key.toLowerCase()] = true;
  e.preventDefault();
});
window.addEventListener('keyup', e => {
  if (document.pointerLockElement === c) keys[e.key.toLowerCase()] = false;
});
window.addEventListener('blur', clearControls);
window.addEventListener('mouseup', () => { if (!touchMode) fire = false; });
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== c) clearControls();
});
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement === c) turn(e.movementX, e.movementY, radiansPerCount());
});
$('full').hidden = !stage.requestFullscreen;
$('full').onclick = () => {
  if (document.fullscreenElement === stage) document.exitFullscreen();
  else stage.requestFullscreen().catch(() => {});
};

requestAnimationFrame(frame);
