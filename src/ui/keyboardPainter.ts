import type { KeyDefinition } from '../data/keyboardLayout';
import { keyboardConfig } from '../data/keyboard';
import {
  autoKeys,
  hasUpgrade,
  isRested,
  learnedBonus,
  ownedKeys,
  type KeyboardState,
  type PressEvent,
} from '../logic/keyboard';
import { createRandom } from '../logic/random';
import { drawLargeCharacter, drawSmallText, smallTextWidth, type DrawRect } from './pixelFont';

// Alle Maße in Spielpixeln. Wie groß ein Spielpixel erscheint, entscheidet keyboardBoard.ts.
export const keyPitchX = 20;
export const keyPitchY = 21;
const keyHeight = 20;
const marginX = 30;
const marginTop = 50;
const marginBottom = 24;

export interface PlacedKey extends KeyDefinition {
  left: number;
  top: number;
  pixelWidth: number;
}

export interface BoardLayout {
  width: number;
  height: number;
  keys: PlacedKey[];
}

export function layoutKeys(state: KeyboardState): BoardLayout {
  const keys = ownedKeys(state);
  const minX = Math.min(...keys.map(({ x }) => x));
  const maxX = Math.max(...keys.map(({ x, width }) => x + width));
  const minRow = Math.min(...keys.map(({ row }) => row));
  const maxRow = Math.max(...keys.map(({ row }) => row));
  return {
    width: (maxX - minX) * keyPitchX + 2 * marginX,
    height: (maxRow - minRow + 1) * keyPitchY + marginTop + marginBottom,
    keys: keys.map((key) => ({
      ...key,
      left: marginX + (key.x - minX) * keyPitchX,
      top: marginTop + (key.row - minRow) * keyPitchY,
      pixelWidth: key.width * keyPitchX - 1,
    })),
  };
}

interface CapPalette {
  outline: string;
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

const readyCap: CapPalette = {
  outline: '#161b22',
  base: '#1f262e',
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
const coolingCap: CapPalette = {
  outline: '#7f86a0',
  base: '#8f96ae',
  front: '#b3b9cd',
  frontDark: '#a4aac0',
  face: '#c6cbdc',
  faceLight: '#d1d5e3',
  edge: '#e4e6f0',
  glint: '#f3f4fa',
  legend: '#ffffff',
  legendShadow: '#9aa1b8',
};

const gold = '#f2b632';
const goldLight = '#ffe08a';
const accent = '#4d8bff';

interface CaseStyle {
  /** Rand um die Tasten. */
  pad: number;
  body: string;
  light: string;
  side: string;
  rim?: string;
  screws?: string;
}

function caseStyle(state: KeyboardState): CaseStyle {
  if (hasUpgrade(state, 'premiumCase')) {
    return { pad: 9, body: '#1d1f2b', light: '#3a3e55', side: '#8a6216', rim: gold, screws: goldLight };
  }
  if (hasUpgrade(state, 'aluminiumCase')) {
    return { pad: 9, body: '#c5cbd9', light: '#eef1f7', side: '#7d869c', rim: '#dfe3ec', screws: '#8d96ab' };
  }
  if (hasUpgrade(state, 'metalFrame')) {
    return { pad: 8, body: '#343c49', light: '#566274', side: '#6d778c', rim: '#a3adc0', screws: '#c5cbd9' };
  }
  if (hasUpgrade(state, 'reinforcedCase')) {
    return { pad: 7, body: '#39424f', light: '#5a6779', side: '#1f252e', screws: '#97a3b6' };
  }
  if (hasUpgrade(state, 'plasticCase')) {
    return { pad: 6, body: '#39424f', light: '#5a6779', side: '#232a34' };
  }
  // Am Anfang nur eine dünne Platte
  return { pad: 3, body: '#2b323c', light: '#414b58', side: '#1b2027' };
}

function switchColor(state: KeyboardState): string {
  if (hasUpgrade(state, 'premiumSwitches')) return gold;
  if (hasUpgrade(state, 'opticalSwitches')) return '#42dcec';
  if (hasUpgrade(state, 'powerSwitches')) return '#ff5a4d';
  if (hasUpgrade(state, 'tactileSwitches')) return '#b9774a';
  if (hasUpgrade(state, 'lightSwitches')) return '#e8ecf4';
  if (hasUpgrade(state, 'mechanicalSwitches')) return '#4d8bff';
  return '#11151a';
}

export interface BoardFrame {
  state: KeyboardState;
  layout: BoardLayout;
  now: number;
  /** Anschläge der letzten Sekunde. */
  events: readonly PressEvent[];
  /** Millisekunden seit Beginn der Abschlussanimation, sonst `undefined`. */
  celebration: number | undefined;
  reducedMotion: boolean;
  /** Dezimalzeichen für Beträge über den Tasten. */
  decimalSeparator: string;
  /** Lage des Steckers, solange er noch nicht steckt. */
  plug: PlugPosition;
  held: boolean;
  /** Millisekunden seit dem Einstecken, sonst `Infinity`. */
  sincePlugged: number;
}

/** Mitte der Steckerspitze. */
export interface PlugPosition {
  x: number;
  y: number;
}

export const plugWidth = 11;
export const plugHeight = 19;

/** Hier sitzt der Stecker, wenn er steckt. */
export function socketPosition(layout: BoardLayout): PlugPosition {
  return { x: Math.round(layout.width / 2), y: 4 };
}

/** Hier liegt der Stecker am Anfang. */
export function loosePlugPosition(layout: BoardLayout): PlugPosition {
  return { x: Math.round(layout.width / 2) + 27, y: 17 };
}

export const celebrationMs = 8000;
export const eventMs = 900;
const burstMs = 520;
const rippleMs = 700;

export function drawBoard(context: CanvasRenderingContext2D, frame: BoardFrame): void {
  const { state, layout } = frame;
  const rect: DrawRect = (color, x, y, width, height) => {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  };
  context.clearRect(0, 0, layout.width, layout.height);

  const lights = createLights(frame);
  drawConnection(rect, frame);
  drawCase(context, rect, frame, lights);

  const autos = new Set(autoKeys(state));
  const nextComboKey = state.combo?.keys[state.combo.progress];
  const stem = switchColor(state);
  for (const key of layout.keys) {
    const light = lights(key);
    if (light) {
      rect(light, key.left - 1, key.top - 1, key.pixelWidth + 2, keyHeight + 2);
    }
    if (key.id === nextComboKey) {
      const blink = frame.reducedMotion || Math.floor(frame.now / 350) % 2 === 0;
      rect(blink ? gold : goldLight, key.left - 1, key.top - 1, key.pixelWidth + 2, keyHeight + 2);
    }
    drawKey(context, rect, frame, key, light, stem, autos.has(key.id));
  }
  if (hasUpgrade(state, 'clearCover')) {
    drawCover(rect, layout);
  }
  drawEvents(rect, frame);
  if (frame.celebration !== undefined && !frame.reducedMotion) {
    drawFireworks(rect, layout, frame.celebration);
  }
}

type Lights = (key: PlacedKey) => string | undefined;

function hsl(hue: number, lightness = 60): string {
  return `hsl(${Math.round(((hue % 360) + 360) % 360)} 92% ${Math.round(lightness)}%)`;
}

const centerOf = (key: PlacedKey): [number, number] => [key.left + key.pixelWidth / 2, key.top + keyHeight / 2];

/** Welche Farbe unter jeder Taste leuchtet, je nach gekaufter Beleuchtung. */
function createLights(frame: BoardFrame): Lights {
  const { state, layout, now, events, reducedMotion, celebration } = frame;
  const time = reducedMotion ? 0 : now;
  if (celebration !== undefined) {
    return (key) => hsl(key.left + key.top - time / 4, 62);
  }
  if (!hasUpgrade(state, 'firstLed')) {
    return () => undefined;
  }
  if (!hasUpgrade(state, 'rgb')) {
    return (key) => (key.group === 'start' ? '#7db4ff' : undefined);
  }
  const cycle = hasUpgrade(state, 'colorCycle') ? time / 25 : 0;
  const sync = hasUpgrade(state, 'rgbSync');
  const ripples = hasUpgrade(state, 'reactiveLight')
    ? events.flatMap(({ key, at }) => {
        const source = layout.keys.find(({ id }) => id === key);
        const age = now - at;
        return source && age < rippleMs ? [{ center: centerOf(source), radius: (age / rippleMs) * 95, age }] : [];
      })
    : [];
  return (key) => {
    const [x, y] = centerOf(key);
    for (const { center, radius, age } of ripples) {
      if (Math.abs(Math.hypot(x - center[0], y - center[1]) - radius) < 13) {
        return hsl(200, 98 - (age / rippleMs) * 25);
      }
    }
    if (sync) {
      // Welle aus der Mitte: Farbe und Helligkeit laufen gemeinsam
      const distance = Math.hypot(x - layout.width / 2, y - layout.height / 2);
      return hsl(distance * 1.6 - cycle * 2.2, 56 + 14 * Math.sin(distance / 22 - time / 260));
    }
    return hsl(x * 1.1 + y * 0.5 - cycle);
  };
}

/** Zieht ein Rechteck um jede Taste. Weil sich die Rechtecke überlappen, entsteht ein Stück. */
function drawAround(rect: DrawRect, layout: BoardLayout, color: string, grow: number, shiftY = 0, gaps = true): void {
  const add = (x: number, y: number, width: number, height: number): void => {
    const cut = grow > 2 ? 2 : 1;
    rect(color, x - grow + cut, y - grow + shiftY, width + 2 * (grow - cut), height + 2 * grow);
    rect(color, x - grow, y - grow + cut + shiftY, width + 2 * grow, height + 2 * (grow - cut));
  };
  for (const key of layout.keys) {
    add(key.left, key.top, key.pixelWidth, keyHeight);
  }
  // Mit Zusatztasten schließt das Gehäuse auch die Lücken.
  if (gaps && layout.keys.some(({ group }) => group === 'extraKeys')) {
    add(marginX, marginTop, layout.width - 2 * marginX - 1, layout.height - marginTop - marginBottom - 1);
  }
}

function drawCase(
  context: CanvasRenderingContext2D,
  rect: DrawRect,
  { state, layout, now, reducedMotion, celebration }: BoardFrame,
  lights: Lights,
): void {
  const style = caseStyle(state);
  const { pad } = style;
  if (hasUpgrade(state, 'lightEffects') || celebration !== undefined) {
    // Schein unter dem Gehäuse
    const middle = layout.keys[Math.floor(layout.keys.length / 2)];
    const glow = (middle && lights(middle)) ?? accent;
    const pulse = reducedMotion ? 0 : Math.sin(now / 500) * 0.08;
    for (const [grow, alpha] of [[pad + 6, 0.18], [pad + 4, 0.28], [pad + 2, 0.4]] as const) {
      context.globalAlpha = alpha + pulse;
      drawAround(rect, layout, glow, grow, 5);
    }
    context.globalAlpha = 1;
  }
  const outline = '#12151b';
  drawAround(rect, layout, outline, pad + 1, 5);
  drawAround(rect, layout, outline, pad + 1);
  drawAround(rect, layout, style.side, pad, 4);
  drawAround(rect, layout, style.side, pad, 2);
  if (style.rim) {
    drawAround(rect, layout, style.rim, pad);
    drawAround(rect, layout, style.light, pad - 2);
    drawAround(rect, layout, style.body, pad - 2, 1);
  } else {
    drawAround(rect, layout, style.light, pad);
    drawAround(rect, layout, style.body, pad, 1);
  }
  if (style.screws) {
    for (const [x, y] of corners(layout)) {
      const inset = Math.ceil(pad / 2) + 1;
      rect('#12151b', x < 0 ? -x - inset : x + inset - 3, y - 1, 3, 3);
      rect(style.screws, x < 0 ? -x - inset : x + inset - 3, y - 1, 2, 2);
    }
  }
  drawAround(rect, layout, '#0d1015', 1, 0, false);
}

/** Ränder der obersten und untersten Reihe. Negatives x steht für die linke Seite. */
function corners(layout: BoardLayout): [number, number][] {
  const tops = layout.keys.map(({ top }) => top);
  return [Math.min(...tops), Math.max(...tops)].flatMap((top) => {
    const row = layout.keys.filter((key) => key.top === top);
    const y = top + keyHeight / 2;
    return [
      [-Math.min(...row.map(({ left }) => left)), y],
      [Math.max(...row.map(({ left, pixelWidth }) => left + pixelWidth)), y],
    ] as [number, number][];
  });
}

/** Glasabdeckung: heller Rand oben und schräge Spiegelungen. */
function drawCover(rect: DrawRect, layout: BoardLayout): void {
  for (const key of layout.keys) {
    rect('rgb(205 235 255 / 10%)', key.left - 1, key.top - 1, key.pixelWidth + 2, keyHeight + 2);
    for (let step = 0; step < 6; step += 1) {
      const x = key.left + ((Math.round(key.x * 7) + 14) % 12) - Math.floor(step / 2);
      if (x >= key.left && x + 2 < key.left + key.pixelWidth) {
        rect('rgb(235 248 255 / 32%)', x, key.top + step, 2, 1);
      }
    }
  }
}

function drawKey(
  context: CanvasRenderingContext2D,
  rect: DrawRect,
  frame: BoardFrame,
  key: PlacedKey,
  light: string | undefined,
  stem: string,
  automatic: boolean,
): void {
  const { state, now, celebration, reducedMotion } = frame;
  const pressed = state.keys[key.id];
  const duration = pressed ? Math.max(1, pressed.readyAt - pressed.pressedAt) : 1;
  const since = pressed ? now - pressed.pressedAt : Infinity;
  let depth = pressDepth(since);
  if (celebration !== undefined && !reducedMotion) {
    depth = Math.sin((key.left + key.top) / 18 - now / 110) > 0.45 ? 2 : 0;
  }
  const palette = hasUpgrade(state, 'ultimate')
    ? { ...readyCap, outline: '#3b2a08', edge: gold, glint: goldLight }
    : readyCap;
  const lit = light && hasUpgrade(state, 'rgb') ? { ...palette, legend: mixWhite(light) } : palette;

  if (since < duration && celebration === undefined) {
    drawCap(rect, coolingCap, key, depth, stem);
    // Die Farbe läuft von unten nach oben zurück in die Taste.
    const filled = Math.floor((since / duration) * keyHeight);
    context.save();
    context.beginPath();
    context.rect(key.left, key.top + keyHeight - filled, key.pixelWidth, filled);
    context.clip();
    drawCap(rect, lit, key, depth, stem);
    context.restore();
  } else {
    drawCap(rect, lit, key, depth, stem);
  }

  const learned = learnedBonus(state, key.id) / keyboardConfig.learning.maxBonus;
  const bar = Math.ceil(learned * 9);
  if (bar > 0) {
    rect(gold, key.left + Math.floor((key.pixelWidth - bar) / 2), key.top + depth + 12, bar, 1);
  }
  if (automatic) {
    rect('#3ddc84', key.left + 2, key.top + depth + 2, 2, 2);
  }
  if (isRested(state, key.id, now)) {
    rect(goldLight, key.left + key.pixelWidth - 5, key.top + depth + 3, 2, 2);
  }
}

function mixWhite(color: string): string {
  return color.startsWith('hsl') ? color.replace(/\d+%\)$/, '86%)') : color;
}

const downMs = 60;
const holdMs = 100;
const upMs = 140;
const travel = 2;

/** Wie tief die Taste gerade steht, in ganzen Pixeln. */
function pressDepth(since: number): number {
  if (since < downMs) {
    return Math.ceil((since / downMs) * travel);
  }
  const rising = (since - downMs - holdMs) / upMs;
  return rising >= 1 ? 0 : Math.round((1 - Math.max(0, rising)) * travel);
}

function drawCap(rect: DrawRect, colors: CapPalette, key: PlacedKey, depth: number, stem: string): void {
  const { left, top, pixelWidth: width, label } = key;
  const bottom = top + keyHeight;
  // Sockel mit Schalter: bleibt stehen, während die Kappe einsinkt
  rect(colors.outline, left, top + 12, width, bottom - top - 12);
  rect(colors.base, left + 1, bottom - 3, width - 2, 2);
  rect(stem, left + Math.floor(width / 2) - 2, bottom - 2, 5, 1);

  const y = top + depth;
  rect(colors.outline, left + 1, y, width - 2, 18);
  rect(colors.outline, left, y + 1, width, 17);
  rect(colors.face, left + 1, y + 1, width - 2, 12);
  for (let row = 0; row < 11; row += 1) {
    const wedge = 2 + Math.floor(row / 2);
    rect(colors.faceLight, left + width - 2 - wedge, y + 2 + row, wedge, 1);
  }
  rect(colors.edge, left + 2, y + 1, width - 4, 1);
  rect(colors.edge, left + width - 2, y + 2, 1, 10);
  rect(colors.glint, left + width - 4, y + 1, 2, 1);
  rect(colors.glint, left + width - 2, y + 2, 1, 2);
  rect(colors.front, left + 1, y + 14, width - 2, 3);
  rect(colors.frontDark, left + 1, y + 16, width - 2, 1);
  rect(colors.faceLight, left + 2, y + 14, 3, 1);

  if ([...label].length === 1) {
    const x = left + Math.floor((width - 5) / 2);
    drawLargeCharacter(rect, label, x, y + 5, colors.legendShadow);
    drawLargeCharacter(rect, label, x, y + 4, colors.legend);
  } else {
    const x = left + Math.floor((width - smallTextWidth(label)) / 2);
    drawSmallText(rect, label, x, y + 6, colors.legendShadow);
    drawSmallText(rect, label, x, y + 5, colors.legend);
  }
}

/** Anschluss mit Kabel und Stecker, oder Funkwellen, sobald die Tastatur kabellos ist. */
function drawConnection(rect: DrawRect, frame: BoardFrame): void {
  const { state, layout, now, reducedMotion } = frame;
  const time = reducedMotion ? 0 : now;
  const socket = socketPosition(layout);
  const startX = socket.x;
  const touching = layout.keys.filter(
    ({ left, pixelWidth }) => left - 3 <= startX && left + pixelWidth + 3 >= startX,
  );
  const caseTop = Math.min(...touching.map(({ top }) => top)) - caseStyle(state).pad;

  if (hasUpgrade(state, 'wireless')) {
    // Kleiner Sender am Gehäuse, davon steigen Wellen zum Empfänger auf
    drawSocket(rect, socket, true);
    rect('#12151b', startX - 5, caseTop - 4, 11, 6);
    rect(accent, startX - 1, caseTop - 2, 3, 1);
    drawWaves(rect, startX, caseTop - 7, Math.floor(time / 260) % 4);
    return;
  }

  const plug = state.pluggedIn ? socket : frame.plug;
  const strong = hasUpgrade(state, 'strongCable');
  const path = cablePath(startX, caseTop, plug, state.pluggedIn);
  const thickness = strong ? 5 : 3;
  const offset = (thickness - 1) / 2;
  for (const [x, y] of path) {
    rect('#12151b', x - offset - 1, y - offset - 1, thickness + 2, thickness + 2);
  }
  path.forEach(([x, y], index) => {
    const braid = strong && Math.floor(index / 3) % 2 === 0;
    rect(braid ? '#7c889c' : '#4a5563', x - offset, y - offset, thickness, thickness);
  });
  if (hasUpgrade(state, 'fastConnection') && state.pluggedIn) {
    // Datenpakete laufen durch das Kabel
    for (let index = Math.floor(time / 40) % 12; index < path.length; index += 12) {
      const [x, y] = path[index] ?? [0, 0];
      rect('#7fd6ff', x - 1, y - 1, 3, 3);
    }
  }
  // Knickschutz am Gehäuse
  rect('#12151b', startX - 5, caseTop - 5, 11, 7);
  rect('#4a5563', startX - 4, caseTop - 4, 9, 2);

  if (state.pluggedIn) {
    drawPlug(rect, plug, hasUpgrade(state, 'betterConnection'), false);
    drawSocket(rect, socket, true);
    if (frame.sincePlugged < 600 && !reducedMotion) {
      drawPlugSparks(rect, socket, frame.sincePlugged / 600);
    }
  } else {
    drawSocket(rect, socket, false);
    if (!frame.held) {
      drawTrail(rect, plug, socket, reducedMotion ? 2 : Math.floor(time / 160));
    }
    drawPlug(rect, plug, hasUpgrade(state, 'betterConnection'), true);
  }
  if (hasUpgrade(state, 'radio')) {
    drawWaves(rect, startX - 14, caseTop - 5, Math.floor(time / 260) % 4);
    rect(accent, startX - 15, caseTop - 3, 3, 3);
  }
}

/** Kasten mit Buchse. Das Lämpchen zeigt, ob die Tastatur verbunden ist. */
function drawSocket(rect: DrawRect, { x }: PlugPosition, connected: boolean): void {
  rect('#12151b', x - 17, 0, 35, 12);
  rect('#4a5563', x - 16, 1, 33, 9);
  rect('#6f7d90', x - 16, 1, 33, 1);
  rect('#343c49', x - 16, 9, 33, 2);
  rect('#0a0c10', x - 5, 6, 11, 6);
  if (!connected) {
    rect(accent, x - 3, 8, 7, 2);
  }
  rect('#12151b', x + 10, 4, 4, 4);
  rect(connected ? '#3ddc84' : '#ff5a4d', x + 11, 5, 2, 2);
}

function drawPlug(rect: DrawRect, { x, y }: PlugPosition, golden: boolean, loose: boolean): void {
  const contact = golden ? '#8a6216' : '#6d778c';
  rect('#12151b', x - 4, y, 9, 9);
  rect(golden ? gold : '#c5cbd9', x - 3, y + 1, 7, 7);
  rect(contact, x - 2, y + 3, 2, 2);
  rect(contact, x + 1, y + 3, 2, 2);
  rect('#12151b', x - 5, y + 8, plugWidth, 11);
  rect(loose ? '#6f7d90' : '#5a6779', x - 4, y + 9, 9, 9);
  rect('#93a0b3', x - 4, y + 9, 9, 1);
  rect('#4a5563', x - 2, y + 12, 5, 1);
  rect('#4a5563', x - 2, y + 14, 5, 1);
}

/** Wandernde Punkte vom Stecker zur Buchse, damit klar ist, wohin er gehört. */
function drawTrail(rect: DrawRect, from: PlugPosition, to: PlugPosition, step: number): void {
  const dots = 5;
  for (let index = 1; index <= dots; index += 1) {
    const t = index / (dots + 1);
    const x = from.x + (to.x - from.x) * t;
    const y = from.y - 3 + (to.y + 10 - from.y) * t - Math.sin(t * Math.PI) * 2;
    rect(step % (dots + 2) === index ? gold : '#9aa5bd', Math.round(x), Math.round(y), 2, 2);
  }
}

function drawPlugSparks(rect: DrawRect, { x }: PlugPosition, progress: number): void {
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const reach = 8 + (1 - (1 - progress) ** 2) * 14;
    const color = index % 2 === 0 ? gold : '#7fd6ff';
    rect(color, Math.round(x + Math.cos(angle) * reach), Math.round(12 + Math.sin(angle) * reach), 2, 2);
  }
}

/** Kabel vom Gehäuse zum Stecker. Lose hängt es durch, eingesteckt schwingt es leicht. */
function cablePath(startX: number, startY: number, plug: PlugPosition, pluggedIn: boolean): [number, number][] {
  const endY = plug.y + plugHeight - 1;
  const slack = pluggedIn ? 5 : 0;
  const bend = pluggedIn ? 8 : 18;
  const points: [number, number][] = [];
  for (let step = 0; step <= 120; step += 1) {
    const t = step / 120;
    const u = 1 - t;
    const along = (a: number, b: number, c: number, d: number): number =>
      Math.round(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d);
    const x = along(startX, startX - slack * 2, plug.x + slack * 2, plug.x);
    const y = along(startY, startY - bend, endY + bend, endY);
    const last = points.at(-1);
    if (last?.[0] !== x || last[1] !== y) {
      points.push([x, y]);
    }
  }
  return points;
}

function drawWaves(rect: DrawRect, x: number, y: number, count: number): void {
  for (let ring = 0; ring < count; ring += 1) {
    const half = 2 + ring * 3;
    const top = y - ring * 4;
    rect(accent, x - half + 1, top - 1, 2 * half - 1, 2);
    rect(accent, x - half - 1, top + 1, 2, 2);
    rect(accent, x + half, top + 1, 2, 2);
  }
}

/** 12345 wird zu 12K, damit die Zahl über eine Taste passt. */
function shortNumber(value: number, decimalSeparator: string): string {
  let text = String(value < 1000 ? value : Math.floor(value));
  if (value >= 1e6) {
    text = `${(value / 1e6).toFixed(1)}M`;
  } else if (value >= 1e4) {
    text = `${Math.round(value / 1000)}K`;
  }
  return text.replace('.', decimalSeparator);
}

const rewardColors: Record<PressEvent['kind'], string> = {
  click: '#ffd45e',
  extra: '#8fc1ff',
  auto: '#6ff0a8',
  combo: '#12151b',
};

function drawEvents(rect: DrawRect, frame: BoardFrame): void {
  const { state, layout, now, events, reducedMotion } = frame;
  const effects = hasUpgrade(state, 'lightEffects');
  for (const event of events) {
    const key = layout.keys.find(({ id }) => id === event.key);
    const age = now - event.at;
    if (key && !reducedMotion && event.kind !== 'auto' && age < burstMs) {
      drawBurst(rect, key, event.at, age / burstMs, effects);
    }
  }
  for (const event of events) {
    const key = layout.keys.find(({ id }) => id === event.key);
    const progress = (now - event.at) / eventMs;
    if (!key || progress >= 1 || progress < 0) {
      continue;
    }
    const text = `+${shortNumber(event.reward, frame.decimalSeparator)}`;
    const width = smallTextWidth(text);
    const left = Math.round(key.left + (key.pixelWidth - width) / 2);
    const rise = reducedMotion ? 6 : (1 - (1 - progress) ** 3) * 8;
    const top = Math.round(key.top - 8 - rise) - (event.kind === 'combo' ? 11 : 0);
    const highlight = event.special || event.kind === 'combo';
    const background = highlight ? gold : '#12151b';
    rect(background, left - 2, top - 1, width + 4, 7);
    rect(background, left - 1, top - 2, width + 2, 9);
    drawSmallText(rect, text, left, top, highlight ? '#12151b' : rewardColors[event.kind]);
  }
}

/** Pixel, die beim Anschlag seitlich hervorspringen. */
function drawBurst(rect: DrawRect, key: PlacedKey, seed: number, progress: number, effects: boolean): void {
  const random = createRandom(Math.floor(seed));
  const eased = 1 - (1 - progress) ** 2;
  const count = effects ? 22 : 10;
  const [centerX, centerY] = centerOf(key);
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = (effects ? 10 : 4) + random() * (effects ? 16 : 8);
    if (progress > 0.6 + random() * 0.4) {
      continue;
    }
    const x = centerX + Math.cos(angle) * (key.pixelWidth / 2 + eased * distance);
    const y = centerY + Math.sin(angle) * (keyHeight / 2 + eased * distance) + progress ** 2 * 5;
    const color = effects ? hsl(random() * 360, 65) : [accent, '#a9c8ff', '#ffd45e', gold][index % 4];
    rect(color ?? accent, Math.round(x), Math.round(y), 1, 1);
  }
}

/** Feuerwerk der Ultimativen Tastatur. */
function drawFireworks(rect: DrawRect, layout: BoardLayout, elapsed: number): void {
  const interval = 260;
  const life = 1100;
  for (let index = Math.max(0, Math.floor((elapsed - life) / interval)); index * interval <= elapsed; index += 1) {
    const age = (elapsed - index * interval) / life;
    if (age >= 1) {
      continue;
    }
    const random = createRandom(index + 1);
    const originX = random() * layout.width;
    const originY = random() * layout.height * 0.8;
    const hue = random() * 360;
    for (let spark = 0; spark < 28; spark += 1) {
      const angle = (spark / 28) * Math.PI * 2;
      const speed = 14 + random() * 26;
      const reach = (1 - (1 - age) ** 2) * speed;
      const size = age < 0.5 ? 2 : 1;
      rect(
        hsl(hue + random() * 50, 85 - age * 30),
        Math.round(originX + Math.cos(angle) * reach),
        Math.round(originY + Math.sin(angle) * reach + age ** 2 * 12),
        size,
        size,
      );
    }
  }
}
