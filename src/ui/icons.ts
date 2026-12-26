/** Eigene Symbole auf einem Raster von 24 × 24, gezeichnet in der Textfarbe. */
const icons = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  trophy:
    '<path d="M7 4h10v6a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 6H3.5a4 4 0 0 0 4 5M17 6h3.5a4 4 0 0 1-4 5M12 15v4M8 20h8"/>',
  bars: '<path d="M5 20v-7M12 20V4M19 20V9" stroke-width="5"/>',
  gear: '<circle cx="12" cy="12" r="5.5" stroke-width="4"/><circle cx="12" cy="12" r="9" stroke-width="3.6" stroke-dasharray="3.6 3.47" stroke-linecap="butt"/>',
  save: '<path d="M4 4h12l4 4v12H4z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  exit: '<path d="M11 4H5v16h6M10 12h10M16 7.5l4.5 4.5-4.5 4.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  back: '<path d="M20 12H4M11 5l-7 7 7 7"/>',
  previous: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5l5 5L19.5 7"/>',
  warning:
    '<path d="M12 3L22 21H2z" fill="currentColor" stroke-linejoin="round"/><path d="M12 10v5M12 18v.1" class="icon-cutout"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  moreMoney:
    '<ellipse cx="12" cy="6.5" rx="7" ry="3" fill="currentColor"/><path d="M5 11.5c0 4 14 4 14 0M5 16.5c0 4 14 4 14 0"/>',
  key: '<path d="M7 4h10l3.5 16h-17z"/><path d="M7.5 14.5h9"/>',
  tree: '<rect x="9" y="2" width="6" height="6" rx="1" fill="currentColor"/><rect x="2" y="16" width="6" height="6" rx="1" fill="currentColor"/><rect x="16" y="16" width="6" height="6" rx="1" fill="currentColor"/><path d="M12 8v4M5 16v-4h14v4"/>',
  // Upgrades
  secondKey: '<rect x="2" y="8" width="8.5" height="9" rx="2" fill="currentColor"/><rect x="13.5" y="8" width="8.5" height="9" rx="2" fill="currentColor"/>',
  keyGroup: '<path d="M6 4h5v5H6zM14 4h5v5h-5zM2.5 14h5v5h-5zM10 14h5v5h-5zM17.5 14h4v5h-4z" fill="currentColor" stroke-width="1"/>',
  numberRow: '<path d="M4 9l2-2v10M10 7.5c4-1.5 5 2 2.5 4.5L10 17h4.5M18 7h3l-2 4c3 0 3 6-1 6"/>',
  letterRow: '<path d="M2 17l4-10 4 10M3.5 13.5h5M14 7v10h4a2.5 2.5 0 0 0 0-5h-4 3.5a2.5 2.5 0 0 0 0-5z"/>',
  fullLayout: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8"/>',
  extraKeys: '<path d="M9 3h6v6H9zM2 12h6v6H2zM9 12h6v6H9zM16 12h6v6h-6z" stroke-width="2"/><path d="M12 6h.1M5 15h.1M12 15h.1M19 15h.1"/>',
  betterConnection: '<path d="M8 3v5M16 3v5M5 8h14v4a7 7 0 0 1-14 0zM12 19v3"/>',
  strongCable: '<path d="M4 20c0-8 16-8 16-16M4 14c0-5 10-6 10-10M10 20c0-4 10-6 10-10"/>',
  fastConnection: '<path d="M2 8h11M2 12h7M2 16h11M14 5l7 7-7 7"/>',
  radio: '<path d="M12 12v9M8 21h8M7.5 7.5a6 6 0 0 0 0 9M16.5 7.5a6 6 0 0 1 0 9M4.5 4.5a10 10 0 0 0 0 15M19.5 4.5a10 10 0 0 1 0 15"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  wireless: '<path d="M2 9a15 15 0 0 1 20 0M5.5 13a10 10 0 0 1 13 0M9 16.800a5 5 0 0 1 6 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
  plasticCase: '<rect x="3" y="6" width="18" height="12" rx="3"/>',
  reinforcedCase: '<path d="M12 2.5l8 3v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10v-6z"/>',
  clearCover: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 14l5-5M12 15l5-5"/>',
  metalFrame: '<rect x="2.5" y="4.5" width="19" height="15" rx="1"/><rect x="7" y="9" width="10" height="6"/>',
  aluminiumCase: '<path d="M7 7h10l4 10H3zM7 7l-1 5h12l-1-5" />',
  premiumCase: '<path d="M7 4h10l5 6-10 11L2 10zM2 10h20M12 21L8 10l4-6 4 6z" stroke-width="2"/>',
  mechanicalSwitches: '<path d="M9 3h6v5H9zM5 8h14v8H5zM8 16v5M16 16v5"/>',
  lightSwitches: '<path d="M20 4C10 4 5 9 5 16l-2 5M5 16c8 1 13-3 15-12M8 13l6-4"/>',
  tactileSwitches: '<path d="M2 17c4 0 4-10 8-10s2 6 5 6 3-3 7-3"/>',
  powerSwitches: '<path d="M3 9v6M6.5 6.5v11M6.5 12h11M17.5 6.5v11M21 9v6"/>',
  opticalSwitches: '<path d="M2 12c5-8 15-8 20 0-5 8-15 8-20 0z"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
  premiumSwitches: '<path d="M3 18h18l1-11-5.5 4.5L12 4l-4.5 7.5L2 7z" fill="currentColor"/>',
  fasterReaction: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5"/>',
  doubleClick: '<path d="M5 5l5 14 2.5-5.5L18 11z" fill="currentColor"/><path d="M15 3l1.5 3M20 6l-2.5 2"/>',
  multitouch: '<circle cx="8" cy="8" r="2" fill="currentColor"/><circle cx="16" cy="8" r="2" fill="currentColor"/><path d="M3.5 8a4.5 4.5 0 0 1 9 0M11.5 8a4.5 4.5 0 0 1 9 0M8 12v8M16 12v8"/>',
  turbo: '<path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  autoPress: '<path d="M19.5 9A8 8 0 1 0 20 13M20 4v5h-5"/>',
  fullAuto: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M9 13v2M15 13v2M1.5 13v3M22.5 13v3"/><circle cx="12" cy="3" r="1" fill="currentColor"/>',
  firstLed: '<path d="M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8zM10 21h4"/>',
  rgb: '<circle cx="12" cy="8.5" r="5"/><circle cx="8" cy="15" r="5"/><circle cx="16" cy="15" r="5"/>',
  colorCycle: '<path d="M3 11a9 9 0 0 1 15.5-5L21 8.5M21 3v5.5h-5.5M21 13a9 9 0 0 1-15.5 5L3 15.5M3 21v-5.5h5.5"/>',
  reactiveLight: '<circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="6"/><path d="M12 1.5v1M12 21.5v1M1.5 12h1M21.5 12h1"/>',
  lightEffects: '<path d="M10 3q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8z" fill="currentColor"/><path d="M19 3v4M17 5h4M19 17v4M17 19h4"/>',
  rgbSync: '<path d="M2 12h3l2-6 4 13 3.5-10 2 5 1-2H22"/>',
  smartKeys: '<path d="M9 4a3 3 0 0 0-4 4 4 4 0 0 0 0 7 3.5 3.5 0 0 0 7 2V5.5A2 2 0 0 0 9 4zM15 4a3 3 0 0 1 4 4 4 4 0 0 1 0 7 3.5 3.5 0 0 1-7 2"/>',
  macro: '<path d="M3 5h7v5H3zM14 4h7M14 9h7M14 14h7M14 19h7M6.5 10v7H10"/>',
  combos: '<path d="M10 14l4-4M8 11l-3 3a3.5 3.5 0 0 0 5 5l3-3M16 13l3-3a3.5 3.5 0 0 0-5-5l-3 3"/>',
  learning: '<path d="M12 5L1.5 10 12 15l10.5-5zM6 12.5V17c3.5 3 8.5 3 12 0v-4.5"/>',
  hyperSpeed: '<path d="M3 5l7 7-7 7zM12 5l7 7-7 7z" fill="currentColor"/>',
  ultimate: '<path d="M12 2l3 7 7 .6-5.400 4.700L18.300 22 12 17.800 5.700 22l1.700-7.700L2 9.600 9 9z" fill="currentColor"/>',
};

export type IconName = keyof typeof icons;

export function icon(name: IconName): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  // Nur feste Zeichnungen von oben, nie Eingaben des Spielers.
  svg.innerHTML = icons[name];
  return svg;
}
