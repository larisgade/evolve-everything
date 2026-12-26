import { describe, expect, it } from 'vitest';
import { keyboardConfig, keyboardUpgrades } from '../data/keyboard';
import {
  achievements,
  buyUpgrade,
  cooldownLeft,
  createKeyboard,
  keyCount,
  pressKey,
  rewardPerPress,
  upgradeStatus,
  type KeyboardState,
} from './keyboard';

const now = 1_000_000;
const { cooldownMs, baseReward, rewardPerLevel } = keyboardConfig;
const rich = (): KeyboardState => ({ ...createKeyboard(), money: 1000 });
const costsOf = (id: string) => keyboardUpgrades.find((entry) => entry.id === id)?.costs ?? [];

describe('pressKey', () => {
  it('bringt Geld und startet die Abklingzeit', () => {
    const state = pressKey(createKeyboard(), 0, now);
    expect(state).toMatchObject({ money: baseReward, totalEarned: baseReward, presses: 1 });
    expect(cooldownLeft(state, 0, now)).toBe(cooldownMs);
  });

  it('wirkt erst nach Ablauf der Abklingzeit wieder', () => {
    const state = pressKey(createKeyboard(), 0, now);
    expect(pressKey(state, 0, now + cooldownMs - 1)).toBe(state);
    expect(pressKey(state, 0, now + cooldownMs).presses).toBe(2);
  });

  it('ignoriert Tasten, die es noch nicht gibt', () => {
    const state = createKeyboard();
    expect(pressKey(state, 1, now)).toBe(state);
    expect(pressKey(state, -1, now)).toBe(state);
  });
});

describe('buyUpgrade', () => {
  it('kauft nichts, wenn das Geld nicht reicht', () => {
    const cost = costsOf('moreMoney')[0] ?? 0;
    const state = { ...createKeyboard(), money: cost - 1 };
    expect(upgradeStatus(state, 'moreMoney')).toBe('tooExpensive');
    expect(buyUpgrade(state, 'moreMoney')).toBe(state);
  });

  it('zieht den Preis ab und erhöht das Geld pro Klick', () => {
    const cost = costsOf('moreMoney')[0] ?? 0;
    const state = buyUpgrade({ ...createKeyboard(), money: cost }, 'moreMoney');
    expect(state.money).toBe(0);
    expect(rewardPerPress(state)).toBe(baseReward + rewardPerLevel);
    expect(pressKey(state, 0, now).money).toBe(baseReward + rewardPerLevel);
  });

  it('hört bei der höchsten Stufe auf', () => {
    let state = rich();
    for (const _ of costsOf('moreMoney')) {
      state = buyUpgrade(state, 'moreMoney');
    }
    expect(state.money).toBe(1000 - costsOf('moreMoney').reduce((sum, cost) => sum + cost, 0));
    expect(upgradeStatus(state, 'moreMoney')).toBe('maxed');
    expect(buyUpgrade(state, 'moreMoney')).toBe(state);
  });

  it('schaltet eine zweite Taste mit eigener Abklingzeit frei', () => {
    const pressed = pressKey(rich(), 0, now);
    const state = buyUpgrade(pressed, 'secondKey');
    expect(keyCount(state)).toBe(2);
    expect(cooldownLeft(state, 1, now)).toBe(0);
    const both = pressKey(state, 1, now + 2000);
    expect(cooldownLeft(both, 0, now + 2000)).toBe(cooldownMs - 2000);
    expect(cooldownLeft(both, 1, now + 2000)).toBe(cooldownMs);
  });

  it('kauft mit unendlich Geld, ohne das echte Geld anzutasten', () => {
    const state = { ...createKeyboard(), money: 3 };
    const bought = buyUpgrade(state, 'secondKey', true);
    expect(bought.money).toBe(3);
    expect(keyCount(bought)).toBe(2);
    expect(buyUpgrade(bought, 'secondKey', true)).toBe(bought);
    expect(buyUpgrade(state, 'future', true)).toBe(state);
  });

  it('verkauft keine geplanten Upgrades', () => {
    const state = rich();
    expect(upgradeStatus(state, 'future')).toBe('planned');
    expect(buyUpgrade(state, 'future')).toBe(state);
  });
});

describe('achievements', () => {
  const doneIds = (state: KeyboardState) =>
    achievements(state).filter((entry) => entry.done).map((entry) => entry.id);

  it('beginnt ohne erreichte Ziele', () => {
    expect(doneIds(createKeyboard())).toEqual([]);
  });

  it('erkennt den ersten Klick und die zweite Taste', () => {
    expect(doneIds(pressKey(createKeyboard(), 0, now))).toEqual(['firstPress']);
    expect(doneIds(buyUpgrade(rich(), 'secondKey'))).toEqual(['secondKey']);
  });

  it('erkennt, dass alle Upgrades gekauft sind', () => {
    let state = rich();
    for (const { id, costs } of keyboardUpgrades) {
      for (const _ of costs) state = buyUpgrade(state, id);
    }
    expect(doneIds(state)).toContain('allUpgrades');
  });
});
