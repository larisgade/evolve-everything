/**
 * Mechanik eines Zauberwürfels mit beliebig vielen Ebenen.
 *
 * Achsen: 0 zeigt nach rechts, 1 nach oben, 2 nach vorn. Eine Seite hat die Nummer
 * `Achse * 2`, dazu 1 für die Gegenseite. Ihre Felder sind nach den beiden übrigen Achsen
 * geordnet, zuerst nach der nächsten (`secondAxis`), dann nach der übernächsten (`thirdAxis`).
 */
export type Axis = 0 | 1 | 2;

/** Dreht die Ebenen `from` bis `to` um so viele Vierteldrehungen gegen den Uhrzeigersinn. */
export interface Turn {
  axis: Axis;
  from: number;
  to: number;
  quarters: 1 | 2 | 3;
}

/** Je Feld: Nummer des Aufklebers mal 8, plus seine Lage (`orientations`). */
export type Stickers = Uint32Array;

export const secondAxis = (axis: number): Axis => ((axis + 1) % 3) as Axis;
export const thirdAxis = (axis: number): Axis => ((axis + 2) % 3) as Axis;

type Point = [number, number];

/** Lage eines Aufklebers: 4 vertauscht die Richtungen, 1 und 2 spiegeln sie. */
export function orient(orientation: number, [x, y]: Point): Point {
  const [a, b] = orientation & 4 ? [y, x] : [x, y];
  return [orientation & 1 ? 1 - a : a, orientation & 2 ? 1 - b : b];
}

const probe: Point = [0.125, 0.25];
const orientations = [0, 1, 2, 3, 4, 5, 6, 7];

/** Findet die Lage, die `from` auf `to` abbildet. */
function findOrientation(from: Point, to: Point): number {
  return orientations.findIndex((orientation) => {
    const [x, y] = orient(orientation, from);
    return x === to[0] && y === to[1];
  });
}

/** Erst die zweite, dann die erste Lage anwenden, vorab für alle Paare berechnet. */
const composed = orientations.map((first) =>
  orientations.map((second) => findOrientation(probe, orient(first, orient(second, probe)))),
);

export function solvedStickers(size: number): Stickers {
  return Uint32Array.from({ length: 6 * size * size }, (_, index) => index * 8);
}

/** Farbe eines Aufklebers: die Seite, auf der er bei gelöstem Würfel sitzt. */
export function stickerColor(sticker: number, size: number): number {
  return Math.floor(sticker / 8 / (size * size));
}

export function isSolved(stickers: Stickers, size: number): boolean {
  const perFace = size * size;
  for (let face = 0; face < 6; face += 1) {
    const color = stickerColor(stickers[face * perFace] ?? 0, size);
    for (let index = 1; index < perFace; index += 1) {
      if (stickerColor(stickers[face * perFace + index] ?? 0, size) !== color) {
        return false;
      }
    }
  }
  return true;
}

export function inverseTurn(turn: Turn): Turn {
  return { ...turn, quarters: (4 - turn.quarters) as Turn['quarters'] };
}

export function turnStickers(stickers: Stickers, size: number, turn: Turn): Stickers {
  let result = stickers;
  for (let quarter = 0; quarter < turn.quarters; quarter += 1) {
    result = quarterTurn(result, size, turn);
  }
  return result;
}

function quarterTurn(stickers: Stickers, size: number, { axis, from, to }: Turn): Stickers {
  const result = stickers.slice();
  const last = size - 1;
  const u = secondAxis(axis);
  const v = thirdAxis(axis);
  for (let face = 0; face < 6; face += 1) {
    const normal = Math.floor(face / 2);
    const side = face % 2 === 0 ? last : 0;
    if (normal === axis && (side < from || side > to)) {
      continue;
    }
    const b = secondAxis(normal);
    const c = thirdAxis(normal);
    // Die Ecke (u, v) wandert nach (−v, u): Seite u kommt auf v, Seite v auf die Gegenseite von u.
    let target = face;
    if (normal === u) {
      target = v * 2 + (face % 2);
    } else if (normal === v) {
      target = u * 2 + (1 - (face % 2));
    }
    const targetNormal = Math.floor(target / 2);
    const move = (position: number[], end: number): number[] => {
      const moved = [...position];
      moved[u] = end - (position[v] ?? 0);
      moved[v] = position[u] ?? 0;
      return moved;
    };
    const inFace = (position: number[]): Point => [
      position[secondAxis(targetNormal)] ?? 0,
      position[thirdAxis(targetNormal)] ?? 0,
    ];
    const start = [0, 0, 0];
    start[b] = probe[0];
    start[c] = probe[1];
    const back = findOrientation(inFace(move(start, 1)), probe);

    // Lage im Zielfeld hängt linear von i und j ab, deshalb genügen drei Probepunkte.
    const corner = (i: number, j: number): number => {
      const position = [0, 0, 0];
      position[normal] = side;
      position[b] = i;
      position[c] = j;
      const [x, y] = inFace(move(position, last));
      return target * size * size + x * size + y;
    };
    const origin = corner(0, 0);
    const stepI = corner(1, 0) - origin;
    const stepJ = corner(0, 1) - origin;
    const [firstI, lastI] = b === axis ? [from, to] : [0, last];
    const [firstJ, lastJ] = c === axis ? [from, to] : [0, last];
    for (let i = firstI; i <= lastI; i += 1) {
      for (let j = firstJ; j <= lastJ; j += 1) {
        const sticker = stickers[(face * size + i) * size + j] ?? 0;
        const orientation = composed[sticker & 7]?.[back] ?? 0;
        result[origin + i * stepI + j * stepJ] = (sticker & ~7) | orientation;
      }
    }
  }
  return result;
}
