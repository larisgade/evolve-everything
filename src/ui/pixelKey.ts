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
  baseDark: string;
  base: string;
  front: string;
  frontDark: string;
  face: string;
  faceLight: string;
  edge: string;
  glint: string;
  legend: string;
  legendShadow: string;
}

const readyPalette: Palette = {
  outline: '#161b22',
  baseDark: '#1f262e',
  base: '#2a333d',
  front: '#33404b',
  frontDark: '#28323b',
  face: '#465562',
  faceLight: '#526371',
  edge: '#6f8391',
  glint: '#9db3c0',
  legend: '#ffffff',
  legendShadow: '#2f3b46',
};

/** Während der Abklingzeit: ausgeblichen, damit die gefüllte Farbe klar absticht. */
const coolingPalette: Palette = {
  outline: '#8f95ad',
  baseDark: '#a4aac0',
  base: '#b0b6ca',
  front: '#bcc1d3',
  frontDark: '#aeb4c8',
  face: '#cdd1e0',
  faceLight: '#d6d9e6',
  edge: '#e4e6f0',
  glint: '#f3f4fa',
  legend: '#ffffff',
  legendShadow: '#a4aac0',
};

const accent = '#2f74ff';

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
const capTop = 10;
const capWidth = 24;
const capHeight = 23;
const baseTop = 26;
const keyBottom = 39;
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

  if (cooling) {
    drawCap(rect, coolingPalette, frame.letter, depth);
    // Die Farbe läuft von unten nach oben zurück in die Taste.
    const filled = Math.floor((sincePress / cooldownMs) * (keyBottom - capTop));
    context.save();
    context.beginPath();
    context.rect(0, keyBottom - filled, keyImageWidth, filled);
    context.clip();
    drawCap(rect, readyPalette, frame.letter, depth);
    context.restore();
  } else {
    drawCap(rect, readyPalette, frame.letter, depth);
    // Lämpchen im Sockel: leuchtet, sobald die Taste bereit ist
    rect(accent, 17, keyBottom - 3, 6, 1);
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

function drawCap(rect: DrawRect, colors: Palette, letter: string, depth: number): void {
  // Sockel: breiter als die Kappe und unbeweglich
  const baseHeight = keyBottom - baseTop;
  rect(colors.outline, capX, baseTop, capWidth, baseHeight);
  rect(colors.outline, capX - 1, baseTop + 1, capWidth + 2, baseHeight - 2);
  rect(colors.base, capX, baseTop + 2, capWidth, baseHeight - 4);
  rect(colors.front, capX, baseTop + 2, 1, baseHeight - 5);
  rect(colors.baseDark, capX, keyBottom - 2, capWidth, 1);

  // Kappe: sinkt beim Drücken in den Sockel
  const top = capTop + depth;
  const faceHeight = 15;
  const frontTop = top + 1 + faceHeight;
  rect(colors.outline, capX + 1, top, capWidth - 2, capHeight);
  rect(colors.outline, capX, top + 1, capWidth, capHeight - 1);
  rect(colors.face, capX + 1, top + 1, capWidth - 2, faceHeight);
  // Lichtkeil von rechts
  for (let row = 0; row < faceHeight - 1; row += 1) {
    const width = 3 + Math.floor(row / 2);
    rect(colors.faceLight, capX + capWidth - 2 - width, top + 2 + row, width, 1);
  }
  rect(colors.edge, capX + 2, top + 1, capWidth - 4, 1);
  rect(colors.edge, capX + capWidth - 2, top + 2, 1, faceHeight - 2);
  rect(colors.glint, capX + capWidth - 5, top + 1, 3, 1);
  rect(colors.glint, capX + capWidth - 2, top + 2, 1, 3);
  // Vorderseite, unten etwas breiter
  rect(colors.outline, capX + 1, frontTop, capWidth - 2, 1);
  rect(colors.front, capX + 1, frontTop + 1, capWidth - 2, 5);
  rect(colors.frontDark, capX + 1, frontTop + 4, capWidth - 2, 2);
  rect(colors.faceLight, capX + 2, frontTop + 1, 5, 1);
  rect(colors.faceLight, capX + 2, frontTop + 2, 1, 1);

  const rows = letters[letter] ?? [];
  drawRows(rect, rows, capX + 9, top + 5, colors.legendShadow);
  drawRows(rect, rows, capX + 9, top + 4, colors.legend);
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
  for (let row = 0; row < 15; row += 1) {
    for (let step = 0; step < 3; step += 1) {
      const x = start + (15 - row) + step;
      if (x >= 0 && x < capWidth - 2) {
        rect(readyPalette.glint, capX + 1 + x, capTop + 1 + row, 1, 1);
      }
    }
  }
}

/** Pixel, die beim Anschlag seitlich unter der Taste hervorspringen. */
function drawBurst(rect: DrawRect, seed: number, progress: number): void {
  const random = createRandom(seed);
  const burstColors = [accent, '#8fb4ff', '#ffd45e', '#f6b92b'];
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
    const x = keyImageWidth / 2 + side * (capWidth / 2 + 1 + eased * distance) - 0.5;
    const y = startY - lift * Math.sin(progress * Math.PI) + progress * progress * 5;
    rect(burstColors[index % burstColors.length] ?? '', Math.round(x), Math.round(y), 1, 1);
  }
}

function drawReward(rect: DrawRect, reward: number, progress: number): void {
  const text = [...`+${reward}`];
  const width = text.length * 4 - 1;
  const left = Math.round((keyImageWidth - width) / 2);
  const top = Math.round(6 - (1 - (1 - progress) ** 3) * 4);
  rect('#161b22', left - 2, top - 1, width + 4, 7);
  rect('#161b22', left - 1, top - 2, width + 2, 9);
  text.forEach((character, index) => {
    drawRows(rect, digits[character] ?? [], left + index * 4, top, '#ffd45e');
  });
}
