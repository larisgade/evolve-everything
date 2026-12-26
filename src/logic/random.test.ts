import { describe, expect, it } from 'vitest';
import { createRandom } from './random';

function take(seed: number, count: number): number[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => random());
}

describe('createRandom', () => {
  it('liefert bei gleichem Startwert dieselbe Folge', () => {
    expect(take(42, 100)).toEqual(take(42, 100));
  });

  it('liefert bei anderem Startwert eine andere Folge', () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });

  it('bleibt im Bereich von 0 bis unter 1 und verteilt sich gleichmäßig', () => {
    const values = take(7, 10_000);
    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean).toBeCloseTo(0.5, 1);
  });
});
