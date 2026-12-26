/** Eigene Schrift für den Schriftzug: kräftige Striche auf 100 Einheiten Höhe, schräg gestellt. */
type Glyph = (stroke: number) => { width: number; path: string };

const glyphs: Record<string, Glyph> = {
  E: (s) => ({
    width: 64,
    path: `M64 ${s / 2}H${s / 2}V${100 - s / 2}H64M${s / 2} 50H58`,
  }),
  V: (s) => {
    const h = s / 2 + 1;
    const slope = (40 - h) / (100 - h);
    const x = h - 20 * slope;
    return { width: 80, path: `M${x} -20L40 ${100 - h}L${80 - x} -20` };
  },
  O: (s) => ({ width: 80, path: roundedBox(80, s) }),
  L: (s) => ({ width: 54, path: `M${s / 2} 0V${100 - s / 2}H54` }),
  R: (s) => {
    const h = s / 2;
    const r = (56 - h) / 2;
    return {
      width: 66,
      path: `M${h} 100V${h}H${66 - h - r}a${r} ${r} 0 0 1 0 ${2 * r}H${h}M30 56L${68 - h} 112`,
    };
  },
  Y: (s) => ({ width: 76, path: `M${s / 2 - 8} -12L38 56L${84 - s / 2} -12M38 54V100` }),
  T: (s) => ({ width: 66, path: `M0 ${s / 2}H66M33 0V100` }),
  H: (s) => ({ width: 70, path: `M${s / 2} 0V100M${70 - s / 2} 0V100M0 50H70` }),
  I: (s) => ({ width: s, path: `M${s / 2} 0V100` }),
  N: (s) => ({ width: 74, path: `M${s / 2} 100V0M${74 - s / 2} 100V0M${s / 2} 0L${74 - s / 2} 100` }),
  G: (s) => {
    const h = s / 2;
    const r = 16;
    const right = 80 - h;
    return {
      width: 80,
      path:
        `M${right} ${h + r}a${r} ${r} 0 0 0 ${-r} ${-r}H${h + r}a${r} ${r} 0 0 0 ${-r} ${r}` +
        `V${100 - h - r}a${r} ${r} 0 0 0 ${r} ${r}H${right - r}a${r} ${r} 0 0 0 ${r} ${-r}V58H44`,
    };
  },
};

function roundedBox(width: number, stroke: number): string {
  const h = stroke / 2;
  const r = 16;
  const across = width - stroke - 2 * r;
  const down = 100 - stroke - 2 * r;
  return (
    `M${h + r} ${h}h${across}a${r} ${r} 0 0 1 ${r} ${r}v${down}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `h${-across}a${r} ${r} 0 0 1 ${-r} ${-r}v${-down}a${r} ${r} 0 0 1 ${r} ${-r}z`
  );
}

const svgNamespace = 'http://www.w3.org/2000/svg';

function svgElement(tag: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

const stroke = 23;
const spacing = 11;

/** Setzt ein Wort ab `x`, `y` in der angegebenen Schrifthöhe. */
function addWord(parent: SVGElement, word: string, x: number, y: number, height: number): void {
  const group = svgElement('g', {
    transform: `translate(${x} ${y}) skewX(-12) scale(${height / 100})`,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': stroke,
    'stroke-miterlimit': 12,
  });
  let left = 0;
  for (const letter of word) {
    const glyph = glyphs[letter]?.(stroke);
    if (!glyph) {
      throw new Error(`Buchstabe fehlt in der Logo-Schrift: ${letter}`);
    }
    // Ein eigenes svg je Buchstabe schneidet überstehende Striche gerade ab.
    const box = svgElement('svg', { x: left, y: 0, width: glyph.width, height: 100 });
    box.append(svgElement('path', { d: glyph.path }));
    group.append(box);
    left += glyph.width + spacing;
  }
  parent.append(group);
}

export function createLogo(): SVGElement {
  const logo = svgElement('svg', {
    class: 'logo',
    viewBox: '14 0 676 270',
    role: 'img',
    'aria-label': 'Evolve Everything',
  });
  const tilted = svgElement('g', { transform: 'rotate(-4 350 135)' });
  addWord(tilted, 'EVOLVE', 150, 28, 82);
  addWord(tilted, 'EVERYTHING', 42, 124, 82);
  tilted.append(
    svgElement('path', { class: 'logo-swoosh', d: 'M50 244Q310 212 640 222Q310 226 74 260Q46 262 50 244Z' }),
    svgElement('path', {
      class: 'logo-sparkle',
      d: 'M620 18Q624 56 660 62Q624 68 620 106Q616 68 580 62Q616 56 620 18Z',
    }),
  );
  logo.append(tilted);
  return logo;
}
