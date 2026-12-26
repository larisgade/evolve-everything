import type { PreviewStyle } from './keyboardPreview';

const colors = {
  top: ['#f4f6fb', '#fad43e', '#f4f6fb', '#2eb25c', '#f4f6fb', '#3470e8', '#f4f6fb', '#e23e38', '#f4f6fb'],
  left: ['#2eb25c', '#2eb25c', '#f48a2c', '#fad43e', '#2eb25c', '#2eb25c', '#2eb25c', '#3470e8', '#2eb25c'],
  right: ['#e23e38', '#3470e8', '#e23e38', '#e23e38', '#e23e38', '#f4f6fb', '#2eb25c', '#e23e38', '#e23e38'],
};
type Side = keyof typeof colors;

/** Lage der drei sichtbaren Seiten in einem Bild von 160 × 100. */
const planes: Record<Side, string> = {
  top: 'matrix(12 6 -12 6 80 9)',
  left: 'matrix(12 6 0 13.6 44 27)',
  right: 'matrix(12 -6 0 13.6 80 45)',
};
const shades: Record<Side, number> = { top: 0, left: 0.12, right: 0.26 };

/** Kleiner Zauberwürfel als Vorschau für die drei Grafikstile. */
export function cubePreview(style: PreviewStyle): Element {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 160 100');
  svg.setAttribute('class', 'preview');
  svg.setAttribute('aria-hidden', 'true');
  if (style === 'retro') {
    // Flach von vorn, wenige klare Farben
    svg.innerHTML =
      '<rect x="42" y="12" width="76" height="76" rx="8" fill="#1d2030"/>' +
      squares(colors.left, (x, y, color) => `<rect x="${47 + x * 23}" y="${17 + y * 23}" width="20" height="20" rx="3" fill="${color}"/>`);
    return svg;
  }
  const [gap, radius] = style === 'model' ? [0.07, 0.2] : [0.1, 0];
  svg.innerHTML =
    '<ellipse cx="80" cy="88" rx="46" ry="8" fill="#8c93b5" opacity=".28"/>' +
    (Object.keys(colors) as Side[])
      .map(
        (side) =>
          `<g transform="${planes[side]}"><rect width="3" height="3" fill="#1d2030"/>${squares(
            colors[side],
            (x, y, color) =>
              `<rect x="${x + gap}" y="${y + gap}" width="${1 - 2 * gap}" height="${1 - 2 * gap}" rx="${radius}" fill="${color}"/>`,
          )}<rect width="3" height="3" fill="#12151b" opacity="${shades[side]}"/></g>`,
      )
      .join('');
  return style === 'pixel' ? pixelated(svg) : svg;
}

function squares(list: string[], draw: (x: number, y: number, color: string) => string): string {
  return list.map((color, index) => draw(index % 3, Math.floor(index / 3), color)).join('');
}

/** Dieselbe Zeichnung auf einer kleinen Leinwand, damit große Pixel entstehen. */
function pixelated(svg: SVGElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 40;
  canvas.className = 'preview pixelated';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('width', '64');
  svg.setAttribute('height', '40');
  const image = new Image();
  image.addEventListener('load', () => context?.drawImage(image, 0, 0));
  image.src = `data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}`;
  return canvas;
}
