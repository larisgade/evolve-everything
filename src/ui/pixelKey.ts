import { createRandom } from '../logic/random';

/** Größe des Bildes in Spielpixeln. Die Größe auf dem Bildschirm steht im CSS. */
export const keyImageWidth = 40;
export const keyImageHeight = 42;

export interface KeyFrame {
  /** Beschriftung der Taste, ein Buchstabe aus `letters`. */
  letter: string;
  /** Millisekunden seit dem letzten Klick, `Infinity` ohne Klick. */
  sincePress: number;
  cooldownMs: number;
  /** Verdientes Geld beim letzten Klick, steigt als Zahl auf. */
  reward: number;
  /** Startwert für die fliegenden Pixel. */
  seed: number;
  reducedMotion: boolean;
}

interface Palette {
  outline: string;
  sideDark: string;
  side: string;
  shade: string;
  base: string;
  dish: string;
  light: string;
  glint: string;
  legend: string;
  legendShadow: string;
}

const readyPalette: Palette = {
  outline: '#0d2b2e',
  sideDark: '#0f5048',
  side: '#15705a',
  shade: '#1f9c70',
  base: '#2fb87c',
  dish: '#43cf8e',
  light: '#85ecae',
  glint: '#dcffe2',
  legend: '#f7fff5',
  legendShadow: '#1b8a68',
};

const coolingPalette: Palette = {
  outline: '#23262f',
  sideDark: '#3a3f4c',
  side: '#4b5160',
  shade: '#6b7282',
  base: '#828a9a',
  dish: '#929aaa',
  light: '#a9b1bf',
  glint: '#c3cad5',
  legend: '#d9dee6',
  legendShadow: '#6b7282',
};

const letters: Record<string, readonly string[]> = {
  E: ['######', '######', '##    ', '##### ', '##### ', '##    ', '######', '######'],
  V: ['##  ##', '##  ##', '##  ##', '##  ##', '##  ##', '######', ' #### ', '  ##  '],
};

const digits: Record<string, readonly string[]> = {
  '+': ['   ', ' # ', '###', ' # ', '   '],
  '0': ['###', '# #', '# #', '# #', '###'],
  '1': [' # ', '## ', ' # ', ' # ', '###'],
  '2': ['## ', '  #', ' # ', '#  ', '###'],
  '3': ['## ', '  #', ' # ', '  #', '## '],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '5': ['###', '#  ', '## ', '  #', '## '],
  '6': [' ##', '#  ', '###', '# #', '###'],
  '7': ['###', '  #', ' # ', ' # ', ' # '],
  '8': ['###', '# #', '###', '# #', '###'],
  '9': ['###', '# #', '###', '  #', '## '],
};

const capX = 8;
const capTop = 11;
const capWidth = 24;
const capBottom = 36;
const travel = 3;
const downMs = 70;
const holdMs = 110;
const upMs = 170;
const burstMs = 520;
const rewardMs = 900;
const glintMs = 420;

/** Wie tief die Taste gerade steht, in ganzen Pixeln. */
function pressDepth(sincePress: number): number {
  if (sincePress < downMs) {
    return Math.ceil((sincePress / downMs) * travel);
  }
  const rising = (sincePress - downMs - holdMs) / upMs;
  return rising >= 1 ? 0 : Math.round((1 - Math.max(0, rising)) * travel);
}

export function drawKey(context: CanvasRenderingContext2D, frame: KeyFrame): void {
  const { sincePress, cooldownMs, reducedMotion } = frame;
  const cooling = sincePress < cooldownMs;
  const depth = pressDepth(sincePress);
  const rect = (color: string, x: number, y: number, width: number, height: number): void => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };

  context.clearRect(0, 0, keyImageWidth, keyImageHeight);
  drawPlate(rect, cooling);

  if (cooling) {
    drawCap(rect, coolingPalette, frame.letter, depth);
    // Die Farbe läuft von unten nach oben zurück in die Taste.
    const height = capBottom - capTop;
    const filled = Math.floor((sincePress / cooldownMs) * height);
    context.save();
    context.beginPath();
    context.rect(0, capBottom - filled, keyImageWidth, filled);
    context.clip();
    drawCap(rect, readyPalette, frame.letter, depth);
    context.restore();
  } else {
    drawCap(rect, readyPalette, frame.letter, depth);
    const glint = (sincePress - cooldownMs) / glintMs;
    if (glint < 1 && !reducedMotion) {
      drawGlint(rect, glint);
    }
  }

  if (sincePress < burstMs && !reducedMotion) {
    drawBurst(rect, frame.seed, sincePress / burstMs);
  }
  if (sincePress < rewardMs) {
    drawReward(rect, frame.reward, reducedMotion ? 0.5 : sincePress / rewardMs);
  }
}

type DrawRect = (color: string, x: number, y: number, width: number, height: number) => void;

function drawPlate(rect: DrawRect, cooling: boolean): void {
  // Gehäuse, in dem die Taste sitzt
  rect('#171a22', 5, 9, 30, 31);
  rect('#171a22', 4, 10, 32, 29);
  rect('#3b4150', 5, 10, 30, 28);
  rect('#5a6275', 5, 10, 30, 1);
  rect('#5a6275', 5, 10, 1, 27);
  rect('#2a2f3b', 5, 37, 30, 1);
  rect('#12141a', 7, 11, 26, 26);
  // Lämpchen: leuchtet, sobald die Taste bereit ist
  rect(cooling ? '#1d212a' : '#7dffb0', 30, 38, 3, 1);
}

function drawCap(rect: DrawRect, colors: Palette, letter: string, depth: number): void {
  const top = capTop + depth;
  const faceHeight = 20;
  const faceBottom = top + faceHeight;

  // Umriss mit abgeschnittenen Ecken
  rect(colors.outline, capX + 1, top, capWidth - 2, capBottom - top);
  rect(colors.outline, capX, top + 1, capWidth, capBottom - top - 2);
  // Vorderseite: wird kürzer, wenn die Taste einsinkt
  rect(colors.side, capX + 1, faceBottom, capWidth - 2, capBottom - faceBottom - 1);
  rect(colors.sideDark, capX + 1, capBottom - 2, capWidth - 2, 1);
  // Oberseite mit Kanten
  rect(colors.base, capX + 1, top + 1, capWidth - 2, faceHeight - 1);
  rect(colors.light, capX + 1, top + 1, capWidth - 2, 1);
  rect(colors.light, capX + 1, top + 1, 1, faceHeight - 2);
  rect(colors.shade, capX + capWidth - 2, top + 2, 1, faceHeight - 2);
  rect(colors.shade, capX + 2, faceBottom - 1, capWidth - 3, 1);
  // Mulde
  rect(colors.shade, capX + 5, top + 3, capWidth - 10, 1);
  rect(colors.shade, capX + 4, top + 4, 1, faceHeight - 8);
  rect(colors.dish, capX + 5, top + 4, capWidth - 10, faceHeight - 8);
  rect(colors.light, capX + 5, faceBottom - 4, capWidth - 10, 1);
  rect(colors.light, capX + capWidth - 5, top + 4, 1, faceHeight - 8);
  for (let x = 0; x < capWidth - 10; x += 2) {
    rect(colors.base, capX + 5 + x, top + 4, 1, 1);
  }
  // Glanzpunkte
  rect(colors.glint, capX + 2, top + 2, 3, 1);
  rect(colors.glint, capX + 2, top + 3, 1, 2);

  const rows = letters[letter] ?? [];
  drawRows(rect, rows, capX + 9, top + 7, colors.legendShadow);
  drawRows(rect, rows, capX + 9, top + 6, colors.legend);
}

function drawRows(rect: DrawRect, rows: readonly string[], x: number, y: number, color: string): void {
  rows.forEach((row, rowIndex) => {
    [...row].forEach((pixel, columnIndex) => {
      if (pixel === '#') {
        rect(color, x + columnIndex, y + rowIndex, 1, 1);
      }
    });
  });
}

/** Heller Streifen, der über die Taste läuft, sobald sie wieder bereit ist. */
function drawGlint(rect: DrawRect, progress: number): void {
  const start = Math.floor(progress * (capWidth + 20)) - 20;
  for (let row = 0; row < 18; row += 1) {
    for (let step = 0; step < 3; step += 1) {
      const x = start + (18 - row) + step;
      if (x >= 0 && x < capWidth - 2) {
        rect(readyPalette.glint, capX + 1 + x, capTop + 1 + row, 1, 1);
      }
    }
  }
}

/** Pixel, die beim Anschlag seitlich unter der Taste hervorspringen. */
function drawBurst(rect: DrawRect, seed: number, progress: number): void {
  const random = createRandom(seed);
  const burstColors = [readyPalette.light, readyPalette.base, '#ffd45e', '#f6b92b'];
  const eased = 1 - (1 - progress) ** 2;
  for (let index = 0; index < 14; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const startY = capTop + 4 + random() * 20;
    const distance = 3 + random() * 6;
    const lift = 2 + random() * 5;
    const life = 0.6 + random() * 0.4;
    if (progress > life) {
      continue;
    }
    const x = keyImageWidth / 2 + side * (capWidth / 2 + eased * distance) - 0.5;
    const y = startY - lift * Math.sin(progress * Math.PI) + progress * progress * 5;
    rect(burstColors[index % burstColors.length] ?? '', Math.round(x), Math.round(y), 1, 1);
  }
}

function drawReward(rect: DrawRect, reward: number, progress: number): void {
  const text = [...`+${reward}`];
  const width = text.length * 4 - 1;
  const left = Math.round((keyImageWidth - width) / 2);
  const top = Math.round(6 - (1 - (1 - progress) ** 3) * 4);
  rect('#5b3410', left - 1, top - 1, width + 2, 7);
  text.forEach((character, index) => {
    drawRows(rect, digits[character] ?? [], left + index * 4, top, '#ffd45e');
  });
}
