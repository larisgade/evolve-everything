/** Eigene Symbole auf einem Raster von 24 × 24, gezeichnet in der Textfarbe. */
const icons = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  trophy:
    '<path d="M7 4h10v6a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 6H3.5a4 4 0 0 0 4 5M17 6h3.5a4 4 0 0 1-4 5M12 15v4M8 20h8"/>',
  bars: '<path d="M5 20v-7M12 20V4M19 20V9" stroke-width="5"/>',
  gear: '<circle cx="12" cy="12" r="5.5" stroke-width="4"/><circle cx="12" cy="12" r="9" stroke-width="3.6" stroke-dasharray="3.6 3.47" stroke-linecap="butt"/>',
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
  coins:
    '<ellipse cx="12" cy="6.5" rx="7" ry="3" fill="currentColor"/><path d="M5 11.5c0 4 14 4 14 0M5 16.5c0 4 14 4 14 0"/>',
  key: '<path d="M7 4h10l3.5 16h-17z"/><path d="M7.5 14.5h9"/>',
  keys: '<rect x="2" y="8" width="8.5" height="9" rx="2" fill="currentColor"/><rect x="13.5" y="8" width="8.5" height="9" rx="2" fill="currentColor"/>',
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
