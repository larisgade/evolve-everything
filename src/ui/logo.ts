/**
 * Eigene Schrift für den Schriftzug: Striche auf 100 Einheiten Höhe, das E ohne Rücken.
 * In EVOLVE wird jeder Buchstabe kräftiger als der vorige.
 */
type Glyph = (stroke: number) => { width: number; path: string };

const glyphs: Record<string, Glyph> = {
  E: (s) => ({ width: 62, path: `M0 ${s / 2}H62M0 50H62M0 ${100 - s / 2}H62` }),
  V: (s) => {
    const h = s / 2 + 1;
    const slope = (40 - h) / (100 - h);
    const x = h - 20 * slope;
    return { width: 80, path: `M${x} -20L40 ${100 - h}L${80 - x} -20` };
  },
  O: (s) => ({ width: 86, path: pill(86, s) }),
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
    const r = 28;
    const right = 82 - h;
    return {
      width: 82,
      path:
        `M${right} ${h + r}a${r} ${r} 0 0 0 ${-r} ${-r}H${h + r}a${r} ${r} 0 0 0 ${-r} ${r}` +
        `V${100 - h - r}a${r} ${r} 0 0 0 ${r} ${r}H${right - r}a${r} ${r} 0 0 0 ${r} ${-r}V56H46`,
    };
  },
};

function pill(width: number, stroke: number): string {
  const h = stroke / 2;
  const r = (width - stroke) / 2;
  const straight = 100 - stroke - 2 * r;
  return `M${h} ${h + r}a${r} ${r} 0 0 1 ${2 * r} 0v${straight}a${r} ${r} 0 0 1 ${-2 * r} 0z`;
}

const svgNamespace = 'http://www.w3.org/2000/svg';

function svgElement(tag: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  return element;
}

/** Setzt ein Wort auf eine feste Breite und liefert die Höhe der Zeile. */
function addWord(
  parent: SVGElement,
  word: string,
  y: number,
  lineWidth: number,
  spacing: number,
  strokeAt: (index: number) => number,
): number {
  const letters = [...word].map((letter, index) => {
    const stroke = strokeAt(index);
    const glyph = glyphs[letter]?.(stroke);
    if (!glyph) {
      throw new Error(`Buchstabe fehlt in der Logo-Schrift: ${letter}`);
    }
    return { ...glyph, stroke };
  });
  const width = letters.reduce((sum, letter) => sum + letter.width + spacing, -spacing);
  const scale = lineWidth / width;
  const group = svgElement('g', { transform: `translate(0 ${y}) scale(${scale})` });
  let x = 0;
  for (const { width: letterWidth, path, stroke } of letters) {
    // Ein eigenes svg je Buchstabe schneidet überstehende Striche gerade ab.
    const box = svgElement('svg', { x, y: 0, width: letterWidth, height: 100 });
    box.append(svgElement('path', { d: path, 'stroke-width': stroke, 'stroke-miterlimit': 12 }));
    group.append(box);
    x += letterWidth + spacing;
  }
  parent.append(group);
  return 100 * scale;
}

export function createLogo(): SVGElement {
  const width = 600;
  const logo = svgElement('svg', {
    class: 'logo',
    role: 'img',
    'aria-label': 'Evolve Everything',
    fill: 'none',
    stroke: 'currentColor',
  });
  const first = addWord(logo, 'EVOLVE', 0, width, 20, (index) => 4 + index * 4);
  const gap = 26;
  const second = addWord(logo, 'EVERYTHING', first + gap, width, 24, () => 13);
  logo.setAttribute('viewBox', `0 0 ${width} ${first + gap + second}`);
  return logo;
}
