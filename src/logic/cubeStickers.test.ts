import { describe, expect, it } from 'vitest';
import {
  inverseTurn,
  isSolved,
  solvedStickers,
  stickerColor,
  turnStickers,
  type Turn,
} from './cubeStickers';

const turn = (axis: Turn['axis'], layer: number, quarters: Turn['quarters'] = 1): Turn => ({
  axis, from: layer, to: layer, quarters,
});
const play = (size: number, ...turns: Turn[]) =>
  turns.reduce((stickers, next) => turnStickers(stickers, size, next), solvedStickers(size));

describe('Würfelmechanik', () => {
  it('kommt nach vier Vierteldrehungen wieder genau zum Anfang, samt Lage der Aufkleber', () => {
    for (const axis of [0, 1, 2] as const) {
      const quarter = turn(axis, 1);
      expect(play(3, quarter)).not.toEqual(solvedStickers(3));
      expect(play(3, quarter, quarter, quarter, quarter)).toEqual(solvedStickers(3));
      expect(play(3, turn(axis, 2, 3), turn(axis, 2, 1))).toEqual(solvedStickers(3));
      expect(play(3, turn(axis, 0, 2))).toEqual(play(3, turn(axis, 0), turn(axis, 0)));
    }
  });

  it('bewegt sich wie ein echter Würfel: R U R′ U′ löst sich nach genau sechs Runden', () => {
    const right = turn(0, 2, 3);
    const up = turn(1, 2, 3);
    const round = [right, up, inverseTurn(right), inverseTurn(up)];
    for (let rounds = 1; rounds <= 6; rounds += 1) {
      const stickers = play(3, ...Array.from({ length: rounds }, () => round).flat());
      expect(isSolved(stickers, 3), `${rounds}`).toBe(rounds === 6);
    }
  });

  it('dreht die obere Ebene richtig herum: rechts kommt nach hinten, vorn nach rechts', () => {
    const stickers = play(3, turn(1, 2));
    const colors = (face: number) =>
      new Set([...stickers.slice(face * 9, face * 9 + 9)].map((sticker) => stickerColor(sticker, 3)));
    expect(colors(0)).toEqual(new Set([0, 4]));
    expect(colors(5)).toEqual(new Set([5, 0]));
    expect(colors(2)).toEqual(new Set([2]));
  });

  it('verliert keinen Aufkleber, auch nicht bei hundert Ebenen', () => {
    const stickers = play(100, { axis: 2, from: 86, to: 99, quarters: 3 }, { axis: 0, from: 40, to: 53, quarters: 1 });
    const numbers = [...stickers].map((sticker) => Math.floor(sticker / 8)).sort((a, b) => a - b);
    expect(numbers.every((number, index) => number === index)).toBe(true);
  });

  it('gilt auch als gelöst, wenn der ganze Würfel gedreht wurde', () => {
    expect(isSolved(play(3, { axis: 1, from: 0, to: 2, quarters: 1 }), 3)).toBe(true);
  });
});
