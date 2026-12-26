export type PreviewStyle = 'retro' | 'pixel' | 'model';

const columns = 7;
const rows = 3;

/** Kleine Tastatur als Vorschau für die drei Grafikstile. */
export function keyboardPreview(style: PreviewStyle): Element {
  if (style === 'pixel') {
    return pixelPreview();
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 160 100');
  svg.setAttribute('class', 'preview');
  svg.setAttribute('aria-hidden', 'true');
  const keys = (draw: (x: number, y: number) => string): string =>
    Array.from({ length: columns * rows }, (_, index) =>
      draw(12 + (index % columns) * 17, 10 + Math.floor(index / columns) * 17),
    ).join('');
  if (style === 'retro') {
    // Flach von oben, wenige klare Farben
    svg.innerHTML =
      '<g transform="translate(12 17)"><rect width="137" height="68" rx="7" fill="#1d2030"/>' +
      '<rect x="4" y="4" width="129" height="56" rx="4" fill="#3b4060"/>' +
      keys((x, y) => `<rect x="${x - 3}" y="${y - 2}" width="14" height="14" rx="2" fill="#e8e3d0"/><rect x="${x - 3}" y="${y + 9}" width="14" height="3" fill="#b9b294"/>`) +
      '</g>';
  } else {
    // Schräg gestellt, mit Höhe und Schatten
    const plane = 'matrix(.86 -.24 .3 .74 6 40)';
    const body = (offset: number, fill: string): string =>
      `<g transform="translate(0 ${offset}) ${plane}"><rect width="137" height="66" rx="9" fill="${fill}"/></g>`;
    svg.innerHTML =
      '<ellipse cx="84" cy="88" rx="64" ry="7" fill="#8c93b5" opacity=".28"/>' +
      Array.from({ length: 9 }, (_, index) => body(9 - index, index < 8 ? '#262a3a' : '#4a5068')).join('') +
      `<g transform="${plane}">` +
      keys((x, y) => `<rect x="${x - 3}" y="${y - 1}" width="14" height="15" rx="3" fill="#1d2030"/><rect x="${x - 2}" y="${y - 3}" width="13" height="13" rx="3" fill="#7d86a3"/><rect x="${x}" y="${y - 2}" width="9" height="4" rx="2" fill="#a4acc6"/>`) +
      '</g>';
  }
  return svg;
}

function pixelPreview(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 25;
  canvas.className = 'preview pixelated';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  const rect = (color: string, x: number, y: number, width: number, height: number): void => {
    if (context) {
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    }
  };
  rect('#1b2328', 2, 4, 36, 17);
  rect('#1b2328', 1, 5, 38, 15);
  rect('#2c363e', 2, 5, 36, 14);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = 3 + column * 5;
      const y = 6 + row * 4;
      rect('#4c5a65', x, y, 4, 3);
      rect('#7f909c', x, y, 4, 1);
      rect('#ffffff', x + 1, y + 1, 1, 1);
    }
  }
  return canvas;
}
