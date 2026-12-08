// Display specifications: native horizontal pixels × vertical pixels / diagonal inches.
// Samsung model prefixes omit the region and carrier suffixes.
const galaxyDisplays = [
  ['G980 G981', 1440, 3200, 6.2], ['G985 G986', 1440, 3200, 6.7],
  ['G988', 1440, 3200, 6.9], ['G780 G781', 1080, 2400, 6.5],
  ['N980 N981', 1080, 2400, 6.7], ['N985 N986', 1440, 3088, 6.9],
  ['G991', 1080, 2400, 6.2], ['G996', 1080, 2400, 6.7],
  ['G998', 1440, 3200, 6.8], ['G990', 1080, 2400, 6.4],
  ['S901 S911', 1080, 2340, 6.1],
  ['S921 S931 S942', 1080, 2340, 6.2],
  ['S906 S916', 1080, 2340, 6.6], ['S908 S918', 1440, 3088, 6.8],
  ['S926 S936 S947', 1440, 3120, 6.7], ['S928', 1440, 3120, 6.8],
  ['S938 S948', 1440, 3120, 6.9], ['S937', 1440, 3120, 6.7],
  ['S711', 1080, 2340, 6.4], ['S721 S731', 1080, 2340, 6.7],
  ['A015', 720, 1520, 5.7], ['A022 A025 A037 A042', 720, 1600, 6.5],
  ['A032 A035 A045 A047 A055 A057 M045 F045', 720, 1600, 6.5],
  ['A056 A065 A066 A075', 720, 1600, 6.6],
  ['A062', 720, 1600, 6.7], ['A115 A207', 720, 1560, 6.4],
  ['A125 A127 A136 A326', 720, 1600, 6.5],
  ['A135 A137 A145 A146 M146 M145 F146', 1080, 2408, 6.6],
  ['A155 A156 M156 F156', 1080, 2340, 6.5],
  ['A165 A166 A175 A176', 1080, 2340, 6.7],
  ['A215', 720, 1600, 6.5], ['A217 A225', 720, 1600, 6.4],
  ['A226 A235', 1080, 2408, 6.6], ['A245', 1080, 2340, 6.5],
  ['A256', 1080, 2340, 6.5], ['A266 A366 A566 M166 F166', 1080, 2340, 6.7],
  ['A315 A325 A336 A515 A516 M215 M315 F415', 1080, 2400, 6.4],
  ['A346 A356 A556', 1080, 2340, 6.6], ['A546', 1080, 2340, 6.4],
  ['A525 A526 A528 A536 M526 M536', 1080, 2400, 6.5],
  ['A715 A716 A725 A736 M515 M625 F625 M546 M556 M558 F546 F556', 1080, 2400, 6.7],
  ['A426 M426', 720, 1600, 6.6], ['A236', 1080, 2408, 6.6],
  ['M136 M236 M336 F236', 1080, 2408, 6.6],
  ['F700 F707 F711', 1080, 2636, 6.7], ['F721 F731 F741', 1080, 2640, 6.7],
  ['F766 F767', 1080, 2520, 6.9], ['F761', 1080, 2640, 6.7],
  ['T220 T225 T227', 800, 1340, 8.7], ['X110 X115 X117', 800, 1340, 8.7],
  ['X130 X135', 800, 1340, 8.7], ['X210 X215 X216', 1200, 1920, 11],
  ['T500 T505 T507', 1200, 2000, 10.4], ['X200 X205 X207', 1200, 1920, 10.5],
  ['P610 P613 P615 P619 P620 P625', 1200, 2000, 10.4],
  ['T730 T733 T735 T736', 1600, 2560, 12.4], ['T870 T875 T876 T878', 1600, 2560, 11],
  ['T970 T975 T976 T978 X800 X806 X808 X810 X816 X818 X820 X826 X828', 1752, 2800, 12.4],
  ['X700 X706 X708 X710 X716 X718 X730 X736', 1600, 2560, 11],
  ['X900 X906 X908 X910 X916 X918 X920 X926 X928 X930 X936', 1848, 2960, 14.6],
  ['X510 X516 X518', 1440, 2304, 10.9], ['X610 X616 X618', 1600, 2560, 12.4],
  ['X520 X526 X528', 1440, 2304, 10.9], ['X620 X626 X628', 1800, 2880, 13.1],
  ['X400 X406', 1320, 2112, 10.9],
];

// Screen signatures are CSS dimensions at default display zoom.
// Pairs with conflicting densities (including older iPhones) use calibration.
const iphoneDisplays = new Map([
  ['375x667@2', 326], ['414x896@3', 458], ['390x844@3', 460], ['428x926@3', 458],
  ['393x852@3', 460], ['430x932@3', 460], ['402x874@3', 460],
  ['440x956@3', 460], ['420x912@3', 460],
]);
const ipadDisplays = new Map([
  ['744x1133@2', 326],
  ['810x1080@2', 264], ['820x1180@2', 264], ['834x1194@2', 264],
  ['834x1210@2', 264], ['1024x1366@2', 264], ['1032x1376@2', 264],
]);

async function detectDisplayDensity() {
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  const ratio = devicePixelRatio || 1;
  const signature = short + 'x' + long + '@' + ratio;
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return iphoneDisplays.get(signature) / ratio || null;
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return ipadDisplays.get(signature) / ratio || null;
  }

  let model = ua;
  try {
    const hints = await navigator.userAgentData?.getHighEntropyValues(['model']);
    model = hints?.model || ua;
  } catch {
    // Browsers can withhold model hints. Some expose a model in the user agent.
  }
  const family = model.match(/SM-([A-Z]\d{3})/i)?.[1]?.toUpperCase();
  if (!family) return null;

  // Folds have two panels. Match the active panel by aspect ratio.
  const foldPanels = {
    F916: [[1768, 2208, 7.6], [816, 2260, 6.2]],
    F926: [[1768, 2208, 7.6], [832, 2268, 6.2]],
    F936: [[1812, 2176, 7.6], [904, 2316, 6.2]],
    F946: [[1812, 2176, 7.6], [904, 2316, 6.2]],
    F956: [[1856, 2160, 7.6], [968, 2376, 6.3]],
    F958: [[1968, 2184, 8], [1080, 2520, 6.5]],
    F966: [[1968, 2184, 8], [1080, 2520, 6.5]],
  };
  const panels = foldPanels[family] || galaxyDisplays
    .filter(([families]) => families.split(' ').includes(family))
    .map(([, width, height, inches]) => [width, height, inches]);
  const panel = panels.reduce((best, candidate) => {
    const distance = ([w, h]) => Math.abs(Math.max(w, h) / Math.min(w, h) - long / short);
    return !best || distance(candidate) <= distance(best) ? candidate : best;
  }, null);
  if (!panel) return null;
  const [width, height, diagonal] = panel;
  const aspect = Math.max(width, height) / Math.min(width, height);
  return Math.abs(aspect - long / short) < 0.15 ? Math.hypot(short, long) / diagonal : null;
}
