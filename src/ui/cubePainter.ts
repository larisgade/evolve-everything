import {
  cubeSize,
  hasCubeUpgrade,
  turnCooldownLeft,
  turnCooldownMs,
  type CubeState,
} from '../logic/cube';
import {
  orient,
  secondAxis,
  stickerColor,
  thirdAxis,
  type Axis,
  type Stickers,
  type Turn,
} from '../logic/cubeStickers';
import { createRandom } from '../logic/random';
import { accent, drawFireworks, drawReward, hsl } from './pixelEffects';
import type { DrawRect } from './pixelFont';

// Der Würfel wird Pixel für Pixel in ein kleines Bild gezeichnet und dann ohne Glättung vergrößert.
// Die Blickrichtung ergibt Kanten im Verhältnis 2:1, die typischen sauberen Treppen der Pixelgrafik.
const pitch = Math.PI / 6;
export const startYaw = Math.PI / 4;

type Color = readonly [number, number, number];
type Vector = [number, number, number];
type Screen = readonly [number, number];

/** Rechts, links, oben, unten, vorn, hinten. */
const stickerColors: readonly Color[] = [
  [226, 62, 56],
  [244, 138, 44],
  [240, 243, 250],
  [250, 212, 62],
  [46, 178, 92],
  [52, 112, 232],
];

export interface CubeLabel {
  at: number;
  reward: number;
  kind: 'click' | 'auto' | 'solved';
  special: boolean;
}

export interface CubeFrame {
  state: CubeState;
  /** Was gerade zu sehen ist. Hinkt dem Spielstand hinterher, solange eine Drehung läuft. */
  stickers: Stickers;
  turning: { turn: Turn; progress: number } | undefined;
  /** Zug, den der Lösungsweg anzeigt. */
  hint: Turn | undefined;
  /** Gewischter Zug, der wartet, bis der Würfel nicht mehr klemmt. */
  waiting: Turn | undefined;
  yaw: number;
  now: number;
  labels: readonly CubeLabel[];
  /** Millisekunden seit dem letzten Lösen, sonst `Infinity`. */
  sinceSolved: number;
  /** Millisekunden seit Beginn der Abschlussanimation, sonst `undefined`. */
  celebration: number | undefined;
  reducedMotion: boolean;
  decimalSeparator: string;
}

/** Kantenlänge in Spielpixeln. Große Würfel brauchen mehr Platz für ihre Felder. */
export function edgeLength(size: number): number {
  if (size >= 100) return 150;
  if (size >= 20) return 124;
  return 60 + size * 4;
}

/** Breite und Höhe des Bildes. */
export function cubeImageSize(size: number): number {
  return Math.ceil(edgeLength(size) * 1.75) + 20;
}

export const labelMs = 1100;
export const solvedEffectMs = 1500;

/** Dreht einen Punkt um eine Achse. */
function rotate(point: Vector, axis: Axis, angle: number): Vector {
  const u = secondAxis(axis);
  const v = thirdAxis(axis);
  const result: Vector = [...point];
  result[u] = point[u] * Math.cos(angle) - point[v] * Math.sin(angle);
  result[v] = point[u] * Math.sin(angle) + point[v] * Math.cos(angle);
  return result;
}

/** Bildschirmpunkt und Tiefe (größer heißt näher) eines Punktes. */
function project([x, y, z]: Vector, yaw: number): Vector {
  const forward = x * Math.sin(yaw) + z * Math.cos(yaw);
  return [
    x * Math.cos(yaw) - z * Math.sin(yaw),
    forward * Math.sin(pitch) - y * Math.cos(pitch),
    forward * Math.cos(pitch) + y * Math.sin(pitch),
  ];
}

export interface CubeHit {
  /** Achse und Richtung der getroffenen Seite. */
  axis: Axis;
  side: 1 | -1;
  /** Feld in allen drei Achsen. */
  cell: Vector;
}

/** Welches Feld liegt an dieser Stelle des Bildes? */
export function hitCube(size: number, yaw: number, x: number, y: number): CubeHit | undefined {
  const edge = edgeLength(size);
  const middle = cubeImageSize(size) / 2;
  for (const axis of [0, 1, 2] as const) {
    for (const side of [1, -1] as const) {
      const face = placeFace(axis, side, [0, size], [0, size], side * (size / 2), size, edge, yaw);
      if (face) {
        const [u, v] = face.locate(x - middle, y - middle);
        if (u >= 0 && v >= 0 && u < size && v < size) {
          const cell: Vector = [0, 0, 0];
          cell[axis] = side > 0 ? size - 1 : 0;
          cell[secondAxis(axis)] = Math.floor(u);
          cell[thirdAxis(axis)] = Math.floor(v);
          return { axis, side, cell };
        }
      }
    }
  }
  return undefined;
}

/** Richtung einer Achse auf dem Bildschirm. */
export function axisOnScreen(axis: Axis, yaw: number): Screen {
  const direction: Vector = [0, 0, 0];
  direction[axis] = 1;
  const [x, y] = project(direction, yaw);
  return [x, y];
}

interface PlacedFace {
  origin: Screen;
  /** Schritt auf dem Bildschirm je Feld in beide Richtungen. */
  stepU: Screen;
  stepV: Screen;
  rangeU: readonly [number, number];
  rangeV: readonly [number, number];
  /** Helligkeit nach der Lage zum Licht. */
  light: number;
  /** Feldkoordinaten zu einem Bildschirmpunkt. */
  locate(x: number, y: number): [number, number];
}

/** Legt ein Rechteck einer Seite auf den Bildschirm. `undefined`, wenn man es nur von hinten sähe. */
function placeFace(
  axis: Axis,
  side: 1 | -1,
  rangeU: readonly [number, number],
  rangeV: readonly [number, number],
  /** Abstand der Fläche von der Mitte, in Feldern. */
  distance: number,
  size: number,
  edge: number,
  yaw: number,
  slab?: { axis: Axis; angle: number },
): PlacedFace | undefined {
  const turned = (point: Vector): Vector => (slab ? rotate(point, slab.axis, slab.angle) : point);
  const normal: Vector = [0, 0, 0];
  normal[axis] = side;
  const [x, y, z] = turned(normal);
  if (project([x, y, z], yaw)[2] <= 0.001) {
    return undefined;
  }
  const corner = (u: number, v: number): Vector => {
    const point: Vector = [0, 0, 0];
    point[axis] = distance;
    point[secondAxis(axis)] = u - size / 2;
    point[thirdAxis(axis)] = v - size / 2;
    return project(turned(point), yaw);
  };
  const scale = edge / size;
  const [originX, originY] = corner(0, 0);
  const [ux, uy] = corner(1, 0);
  const [vx, vy] = corner(0, 1);
  const origin: Screen = [originX * scale, originY * scale];
  const stepU: Screen = [(ux - originX) * scale, (uy - originY) * scale];
  const stepV: Screen = [(vx - originX) * scale, (vy - originY) * scale];
  const determinant = stepU[0] * stepV[1] - stepU[1] * stepV[0];
  // Licht von oben links vorn, in Blickrichtung gerechnet. Grobe Stufen passen zum Pixelstil.
  const left = -(x * Math.cos(yaw) - z * Math.sin(yaw));
  const front = x * Math.sin(yaw) + z * Math.cos(yaw);
  const brightness = 0.62 + 0.38 * Math.max(0, y) + 0.14 * left + 0.16 * Math.max(0, front);
  return {
    origin,
    stepU,
    stepV,
    rangeU,
    rangeV,
    light: Math.round(Math.min(1, brightness) * 16) / 16,
    locate(px, py) {
      const dx = px - origin[0];
      const dy = py - origin[1];
      return [
        (dx * stepV[1] - dy * stepV[0]) / determinant,
        (dy * stepU[0] - dx * stepU[1]) / determinant,
      ];
    },
  };
}

/** Kleine, feste Zufallszahl zu zwei ganzen Zahlen. */
function noise(a: number, b: number): number {
  let value = Math.imul(a + 17, 0x9e3779b1) ^ Math.imul(b + 91, 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) / 2 ** 32;
}

const mix = (a: Color, b: Color, amount: number): Color => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];
const scaled = (color: Color, factor: number): Color => [color[0] * factor, color[1] * factor, color[2] * factor];

function rainbow(position: number): Color {
  const channel = (shift: number): number => 150 + 105 * Math.cos((position + shift) * Math.PI * 2);
  return [channel(0), channel(-1 / 3), channel(1 / 3)];
}

const goldColor: Color = [242, 182, 50];
const white: Color = [255, 255, 255];

interface Look {
  body: Color;
  worn: boolean;
  torn: boolean;
  caps: boolean;
  gems: boolean;
  glow: boolean;
  rainbow: boolean;
}

function lookOf(state: CubeState): Look {
  const has = (id: Parameters<typeof hasCubeUpgrade>[1]): boolean => hasCubeUpgrade(state, id);
  let body: Color = [82, 74, 62];
  if (has('ultimate')) body = goldColor;
  else if (has('metalBody')) body = [172, 182, 202];
  else if (has('cleaned')) body = [38, 42, 54];
  return {
    body,
    worn: !has('cleaned'),
    torn: !has('newStickers'),
    caps: has('colorCaps'),
    gems: has('gemstones'),
    glow: has('glow'),
    rainbow: has('rainbowEdges'),
  };
}

/** Zeichnet alles: Schatten, Würfel, Funken und Beträge. */
export function createCubePainter() {
  const buffer = document.createElement('canvas');
  const bufferContext = buffer.getContext('2d');
  let image: ImageData | undefined;

  return (context: CanvasRenderingContext2D, frame: CubeFrame): void => {
    const { state, now, reducedMotion } = frame;
    const size = cubeSize(state);
    const extent = cubeImageSize(size);
    const edge = edgeLength(size);
    const time = reducedMotion ? 0 : now;
    const rect: DrawRect = (color, x, y, width, height) => {
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    };
    if (!bufferContext) {
      return;
    }
    if (image?.width !== extent) {
      buffer.width = extent;
      buffer.height = extent;
      image = bufferContext.createImageData(extent, extent);
    }
    context.clearRect(0, 0, extent, extent);

    const floating = hasCubeUpgrade(state, 'hologram');
    const lift = floating ? Math.round(4 + Math.sin(time / 700) * 3) : 0;
    drawGround(context, rect, frame, extent, edge, lift);
    if (hasCubeUpgrade(state, 'trail') && frame.turning && !reducedMotion) {
      drawTrail(rect, frame, frame.turning, extent, edge, size, lift);
    }
    paintCube(image, frame, size, edge, lift, time);
    bufferContext.putImageData(image, 0, 0);
    context.drawImage(buffer, 0, 0);

    if (frame.sinceSolved < solvedEffectMs && !reducedMotion) {
      drawConfetti(rect, extent, edge, frame.sinceSolved / solvedEffectMs, now - frame.sinceSolved);
      if (hasCubeUpgrade(state, 'fireworks')) {
        drawFireworks(rect, { width: extent, height: extent }, frame.sinceSolved);
      }
    }
    if (frame.celebration !== undefined && !reducedMotion) {
      drawFireworks(rect, { width: extent, height: extent }, frame.celebration);
    }
    drawCooldown(rect, state, now, extent);
    drawLabels(rect, frame, extent, edge);
  };
}

/** Schatten unter dem Würfel, mit „Schwebender Würfel“ eine leuchtende Plattform. */
function drawGround(
  context: CanvasRenderingContext2D,
  rect: DrawRect,
  { state, now, reducedMotion }: CubeFrame,
  extent: number,
  edge: number,
  lift: number,
): void {
  const centerY = extent / 2 + edge * 0.433 + 3;
  const ellipse = (radius: number, y: number, color: string, alpha: number): void => {
    context.globalAlpha = alpha;
    for (let row = -Math.floor(radius / 2); row <= radius / 2; row += 1) {
      const half = Math.round(Math.sqrt(Math.max(0, 1 - (row / (radius / 2)) ** 2)) * radius);
      rect(color, Math.round(extent / 2) - half, Math.round(y + row), half * 2, 1);
    }
    context.globalAlpha = 1;
  };
  if (!hasCubeUpgrade(state, 'hologram')) {
    ellipse(edge * 0.78, centerY, '#12151b', 0.16);
    ellipse(edge * 0.7, centerY - 1, '#12151b', 0.18);
    return;
  }
  ellipse(edge * 0.8, centerY + 3, '#12151b', 0.75);
  ellipse(edge * 0.76, centerY + 1, '#2b3550', 1);
  const time = reducedMotion ? 0 : now;
  for (let ring = 0; ring < 3; ring += 1) {
    const phase = (time / 1800 + ring / 3) % 1;
    ellipse(edge * (0.3 + phase * 0.42), centerY + 1 - lift * phase * 0.3, '#6fc4ff', (1 - phase) * 0.3);
  }
}

function paintCube(
  image: ImageData,
  frame: CubeFrame,
  size: number,
  edge: number,
  lift: number,
  time: number,
): void {
  const pixels = image.data;
  pixels.fill(0);
  const middle = image.width / 2;
  const { turning, yaw } = frame;
  const look = lookOf(frame.state);
  const cell = edge / size;

  // Der Würfel besteht aus bis zu drei Scheiben entlang der Drehachse, von hinten nach vorn gezeichnet.
  const axis = turning?.turn.axis ?? 1;
  const from = turning?.turn.from ?? 0;
  const to = (turning?.turn.to ?? size - 1) + 1;
  const quarters = turning ? (turning.turn.quarters === 3 ? -1 : turning.turn.quarters) : 0;
  const angle = turning ? turning.progress * quarters * (Math.PI / 2) : 0;
  const slabs = (
    [
      [0, from, 0],
      [from, to, angle],
      [to, size, 0],
    ] as const
  ).filter(([start, end]) => end > start);
  const axisDirection: Vector = [0, 0, 0];
  axisDirection[axis] = 1;
  if (project(axisDirection, yaw)[2] < 0) {
    slabs.reverse();
  }

  for (const [start, end, slabAngle] of slabs) {
    for (const normal of [0, 1, 2] as const) {
      for (const side of [1, -1] as const) {
        const range = (other: Axis): [number, number] => (other === axis ? [start, end] : [0, size]);
        const boundary = normal === axis ? (side > 0 ? end : start) : side > 0 ? size : 0;
        const face = placeFace(
          normal, side, range(secondAxis(normal)), range(thirdAxis(normal)),
          boundary - size / 2, size, edge, yaw,
          slabAngle === 0 ? undefined : { axis, angle: slabAngle },
        );
        if (face) {
          const outside = boundary === (side > 0 ? size : 0);
          const color = outside
            ? stickerShader(frame, look, normal, side, face, size, cell, time)
            : (): Color => scaled(look.body, 0.45 * face.light);
          fillFace(pixels, image.width, middle, middle - lift, face, color);
        }
      }
    }
  }
  drawOutline(pixels, image.width);
}

type Shader = (u: number, v: number) => Color;

function fillFace(
  pixels: Uint8ClampedArray,
  width: number,
  middleX: number,
  middleY: number,
  { origin, stepU, stepV, rangeU, rangeV, locate }: PlacedFace,
  shade: Shader,
): void {
  const corners = rangeU.flatMap((u) =>
    rangeV.map((v) => [origin[0] + u * stepU[0] + v * stepV[0], origin[1] + u * stepU[1] + v * stepV[1]] as const),
  );
  const bound = (values: number[], middle: number): [number, number] => [
    Math.max(0, Math.floor(Math.min(...values) + middle)),
    Math.min(width - 1, Math.ceil(Math.max(...values) + middle)),
  ];
  const [left, right] = bound(corners.map(([x]) => x), middleX);
  const [top, bottom] = bound(corners.map(([, y]) => y), middleY);
  // Kleine Zugabe, damit zwischen zwei Flächen keine Lücke bleibt
  const slack = 1e-6;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const [u, v] = locate(x + 0.5 - middleX, y + 0.5 - middleY);
      if (u >= rangeU[0] - slack && u <= rangeU[1] + slack && v >= rangeV[0] - slack && v <= rangeV[1] + slack) {
        const [red, green, blue] = shade(u, v);
        const index = (y * width + x) * 4;
        pixels[index] = red;
        pixels[index + 1] = green;
        pixels[index + 2] = blue;
        pixels[index + 3] = 255;
      }
    }
  }
}

/** Dunkle Linie um den ganzen Würfel, wie bei den Tastenkappen. */
function drawOutline(pixels: Uint8ClampedArray, width: number): void {
  const solid = (index: number): boolean => pixels[index + 3] === 255;
  for (let y = 1; y < width - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4;
      if (
        !solid(index) &&
        (solid(index - 4) || solid(index + 4) || solid(index - width * 4) || solid(index + width * 4))
      ) {
        pixels[index] = 18;
        pixels[index + 1] = 21;
        pixels[index + 2] = 27;
        // Knapp unter 255, damit die Linie nicht selbst wieder als Fläche zählt
        pixels[index + 3] = 254;
      }
    }
  }
}

/** Farbe jedes Pixels einer Außenseite: Körper, Aufkleber, Kanten und alle gekauften Verzierungen. */
function stickerShader(
  frame: CubeFrame,
  look: Look,
  normal: Axis,
  side: 1 | -1,
  face: PlacedFace,
  size: number,
  cell: number,
  time: number,
): Shader {
  const { stickers } = frame;
  const offset = (normal * 2 + (side > 0 ? 0 : 1)) * size * size;
  const axisU = secondAxis(normal);
  const axisV = thirdAxis(normal);
  const border = cell >= 12 ? 1.7 : cell >= 8 ? 1.2 : cell >= 5 ? 0.75 : 0;
  const bevel = cell >= 10 ? 2 : 0;
  // Welche Kante eines Feldes zeigt nach oben und fängt das Licht?
  const upward = ([x, y]: Screen): number => {
    const steepness = -y / Math.hypot(x, y);
    return Math.abs(steepness) > 0.4 ? Math.sign(steepness) : 0;
  };
  const upU = upward(face.stepU);
  const upV = upward(face.stepV);

  /** Markierung einer Ebene. `along` läuft in Drehrichtung, `across` quer dazu. */
  const inTurn = (turn: Turn, u: number, v: number): boolean => {
    let layer = side > 0 ? size - 1 : 0;
    if (turn.axis === axisU) layer = Math.floor(u);
    if (turn.axis === axisV) layer = Math.floor(v);
    return layer >= turn.from && layer <= turn.to;
  };
  const { hint, waiting } = frame.turning ? { hint: undefined, waiting: undefined } : frame;
  const chevron = (turn: Turn, u: number, v: number): boolean => {
    if (turn.axis === normal) {
      return false;
    }
    const [along, across] = turn.axis === axisU ? [v, u] : [u, v];
    const width = turn.to - turn.from + 1;
    // Fläche `normal` bewegt sich bei positiver Drehung zur jeweils nächsten Achse
    const forward = (secondAxis(turn.axis) === normal ? 1 : -1) * side * (turn.quarters === 3 ? -1 : 1);
    const position = (along / size) * forward;
    const sideways = Math.abs((across - turn.from) / width - 0.5);
    const phase = position * 3 + sideways * 0.7 - time / 500;
    return sideways < 0.36 && phase - Math.floor(phase) < 0.24;
  };
  const blink = Math.floor(time / 400) % 2 === 0;

  return (u, v) => {
    const cellU = Math.min(size - 1, Math.max(0, Math.floor(u)));
    const cellV = Math.min(size - 1, Math.max(0, Math.floor(v)));
    const sticker = stickers[offset + cellU * size + cellV] ?? 0;
    const partU = u - cellU;
    const partV = v - cellV;
    const id = Math.floor(sticker / 8);
    const base = stickerColors[stickerColor(sticker, size)] ?? white;
    // Bei sehr kleinen Feldern bleibt vom Körper nur der Rahmen um die ganze Seite.
    const toEdge =
      border > 0
        ? Math.min(partU, 1 - partU, partV, 1 - partV) * cell
        : Math.min(u, size - u, v, size - v) * cell;
    const hinted = hint !== undefined && inTurn(hint, u, v);

    let color: Color;
    if (toEdge < (border || 2)) {
      color = look.caps && !look.rainbow ? mix(scaled(base, 0.5), look.body, 0.55) : look.body;
      if (look.worn && noise(Math.floor(u * cell), Math.floor(v * cell)) < 0.3) {
        color = scaled(color, 0.78);
      }
      if (look.rainbow) {
        color = mix(color, rainbow((u + v) / size / 2 + normal / 3 - time / 3000), 0.6);
      }
      if (hinted) {
        color = blink ? goldColor : mix(goldColor, white, 0.45);
      }
    } else {
      color = stickerPixel(look, base, id, sticker & 7, partU, partV, cell, time);
      if (bevel > 0) {
        const lit = (part: number, up: number): number =>
          up === 0 ? 0 : (up > 0 ? 1 - part : part) * cell < border + bevel ? 1 : (up > 0 ? part : 1 - part) * cell < border + bevel + 1 ? -1 : 0;
        const edgeLight = lit(partU, upU) || lit(partV, upV);
        if (edgeLight > 0) color = mix(color, white, look.worn ? 0.12 : 0.38);
        if (edgeLight < 0) color = scaled(color, 0.74);
      }
    }
    color = scaled(color, look.glow ? Math.min(1.08, face.light + 0.14) : face.light);
    if (hinted && hint && chevron(hint, u, v)) {
      color = mix(color, white, 0.8);
    } else if (waiting && inTurn(waiting, u, v)) {
      color = mix(color, white, 0.3);
    }
    if (frame.sinceSolved < 700 && !frame.reducedMotion) {
      // Ein heller Streifen läuft über den gelösten Würfel
      const sweep = (u + v) / size / 2 - frame.sinceSolved / 600 + 0.2;
      if (Math.abs(sweep) < 0.12) color = mix(color, white, 0.7);
    }
    return color;
  };
}

function stickerPixel(
  look: Look,
  base: Color,
  id: number,
  orientation: number,
  partU: number,
  partV: number,
  cell: number,
  time: number,
): Color {
  let color = base;
  if (look.torn && cell >= 8) {
    // Schmutz und Risse hängen am Aufkleber und drehen sich mit ihm mit.
    const [x, y] = orient(orientation, [partU, partV]);
    const pixelX = Math.floor(x * cell);
    const pixelY = Math.floor(y * cell);
    const grain = noise(id * 64 + pixelX, pixelY);
    if (id % 3 === 0 && (x + y) * cell < 11 + noise(id, pixelX) * 5) {
      return scaled(look.body, 0.85);
    }
    if (id % 5 === 1 && Math.abs(x * 0.8 + y * 0.5 - 0.7) * cell < 0.8) {
      return mix(base, look.body, 0.7);
    }
    if (look.worn) {
      const gray = (base[0] + base[1] + base[2]) / 3;
      color = mix(mix(base, [gray, gray, gray], 0.3), [112, 92, 62], 0.24 + noise(id, 5) * 0.14);
      if (grain < 0.13) color = scaled(color, 0.76);
    } else if (grain < 0.05) {
      color = scaled(color, 0.86);
    }
  }
  if (cell < 5) {
    // Winzige Felder unterscheiden sich nur leicht in der Helligkeit.
    color = scaled(color, 0.84 + noise(id, 3) * 0.24);
  }
  if (look.gems) {
    // Schliff: vier Facetten um eine helle Tafel
    const x = partU - 0.5;
    const y = partV - 0.5;
    if (cell >= 5) {
      const table = Math.max(Math.abs(x), Math.abs(y)) < 0.2;
      const facet = Math.abs(x) > Math.abs(y) ? (x > 0 ? 0.78 : 1.12) : y > 0 ? 0.92 : 1.24;
      color = table ? mix(base, white, 0.35) : scaled(base, facet);
    }
    if (noise(id, Math.floor(time / 180)) < 0.012) {
      color = mix(color, white, 0.85);
    }
  } else if (look.glow && cell >= 5) {
    const center = 1 - Math.max(Math.abs(partU - 0.5), Math.abs(partV - 0.5)) * 2;
    color = mix(color, white, Math.round(center * 3) * 0.07 + Math.sin(time / 600 + id) * 0.03);
  }
  return color;
}

/** Leuchtende Pixel, die der drehenden Ebene hinterherziehen. */
function drawTrail(
  rect: DrawRect,
  frame: CubeFrame,
  { turn, progress }: { turn: Turn; progress: number },
  extent: number,
  edge: number,
  size: number,
  lift: number,
): void {
  const quarters = turn.quarters === 3 ? -1 : turn.quarters;
  const radius = edge * 0.74;
  const layer = (((turn.from + turn.to + 1) / 2 - size / 2) / size) * edge;
  for (let arm = 0; arm < 4; arm += 1) {
    for (let step = 0; step < 16; step += 1) {
      const angle = (arm + 0.5 + (progress - step * 0.03) * quarters) * (Math.PI / 2);
      if (step * 0.03 > progress) {
        break;
      }
      const point: Vector = [0, 0, 0];
      point[turn.axis] = layer;
      point[secondAxis(turn.axis)] = Math.cos(angle) * radius;
      point[thirdAxis(turn.axis)] = Math.sin(angle) * radius;
      const [x, y] = project(point, frame.yaw);
      const thickness = step < 5 ? 3 : step < 11 ? 2 : 1;
      rect(
        hsl(200 + step * 9 + arm * 20, 78 - step * 2),
        Math.round(extent / 2 + x),
        Math.round(extent / 2 - lift + y),
        thickness,
        thickness,
      );
    }
  }
}

function drawConfetti(rect: DrawRect, extent: number, edge: number, progress: number, seed: number): void {
  const random = createRandom(Math.floor(seed));
  const eased = 1 - (1 - progress) ** 2;
  for (let index = 0; index < 60; index += 1) {
    const angle = random() * Math.PI * 2;
    const reach = edge * (0.45 + random() * 0.5) * eased;
    const hue = random() * 360;
    if (progress > 0.55 + random() * 0.45) {
      continue;
    }
    rect(
      hsl(hue, 62),
      Math.round(extent / 2 + Math.cos(angle) * reach),
      Math.round(extent / 2 + Math.sin(angle) * reach + progress ** 2 * 30),
      2,
      2,
    );
  }
}

/** Balken unter dem Würfel: voll heißt bereit. */
function drawCooldown(rect: DrawRect, state: CubeState, now: number, extent: number): void {
  const total = Math.max(turnCooldownMs(state), state.readyAt - state.turnedAt);
  const left = turnCooldownLeft(state, now);
  const width = 50;
  const x = Math.round((extent - width) / 2);
  const y = extent - 8;
  const filled = Math.round(width * (1 - Math.min(1, left / total)));
  rect('#12151b', x - 1, y - 1, width + 2, 6);
  rect('#3a4150', x, y, width, 4);
  rect(left === 0 ? '#3ddc84' : accent, x, y, filled, 4);
  rect(left === 0 ? '#a4f5c8' : '#a9c8ff', x, y, filled, 1);
}

const labelColors: Record<CubeLabel['kind'], string> = {
  click: '#ffd45e',
  auto: '#6ff0a8',
  solved: '#12151b',
};

function drawLabels(rect: DrawRect, frame: CubeFrame, extent: number, edge: number): void {
  for (const { at, reward, kind, special } of frame.labels) {
    const progress = (frame.now - at) / labelMs;
    if (progress < 0 || progress >= 1) {
      continue;
    }
    const rise = frame.reducedMotion ? 5 : (1 - (1 - progress) ** 3) * 10;
    const top = Math.max(12, extent / 2 - edge * 0.787 - 2) - rise - (kind === 'solved' ? 0 : -10);
    const center = extent / 2 + (kind === 'auto' ? edge * 0.45 : 0);
    drawReward(
      rect, reward, frame.decimalSeparator, center, Math.max(3, Math.round(top)), labelColors[kind],
      special || kind === 'solved',
    );
  }
}

