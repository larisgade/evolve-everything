import { describe, expect, it } from 'vitest';
import { branches, keyboardConfig, keyboardUpgrades, type UpgradeId } from '../data/keyboard';
import { keyboardLayout } from '../data/keyboardLayout';
import {
  achievements,
  autoKeys,
  buyUpgrade,
  cooldownLeft,
  cooldownMs,
  createKeyboard as createUnplugged,
  findUpgrade,
  hasUpgrade,
  isRested,
  learnedBonus,
  nextCost,
  ownedKeys,
  plugIn,
  pressKey,
  rewardPerPress,
  runAutomation,
  upgradeStatus,
  type KeyboardState,
} from './keyboard';
import { roundMoney } from './shop';
import { simulatePlay } from './simulatePlay';

const now = 1_000_000;
const { baseReward, rewardPerLevel } = keyboardConfig;
const createKeyboard = () => plugIn(createUnplugged());
const ids = (state: KeyboardState) => ownedKeys(state).map(({ id }) => id);

/** Tastatur, auf der genau diese Upgrades gekauft sind. */
function withUpgrades(...upgrades: UpgradeId[]): KeyboardState {
  const state = createKeyboard();
  for (const id of upgrades) {
    state.upgrades[id] = 1;
  }
  return state;
}

describe('Tasten', () => {
  it('beginnen mit E und wachsen in sinnvoller Nachbarschaft', () => {
    expect(ids(createKeyboard())).toEqual(['E']);
    expect(ids(withUpgrades('secondKey'))).toEqual(['E', 'R']);
    expect(ids(withUpgrades('secondKey', 'keyGroup')).sort()).toEqual(['4', '5', 'E', 'R', 'T']);
  });

  it('haben eindeutige Namen und überlappen sich nicht', () => {
    expect(new Set(keyboardLayout.map(({ id }) => id)).size).toBe(keyboardLayout.length);
    for (const a of keyboardLayout) {
      for (const b of keyboardLayout) {
        if (a !== b && a.row === b.row) {
          expect(a.x + a.width <= b.x || b.x + b.width <= a.x, `${a.id} und ${b.id}`).toBe(true);
        }
      }
    }
  });
});

describe('pressKey', () => {
  it('bringt Geld und startet die Abklingzeit', () => {
    const { state, events } = pressKey(createKeyboard(), 'E', now);
    expect(state).toMatchObject({ money: baseReward, totalEarned: baseReward, presses: 1 });
    expect(events).toMatchObject([{ key: 'E', reward: baseReward, kind: 'click' }]);
    expect(cooldownLeft(state, 'E', now)).toBe(5000);
    expect(pressKey(state, 'E', now + 4999).events).toEqual([]);
    expect(pressKey(state, 'E', now + 5000).state.presses).toBe(2);
  });

  it('ignoriert Tasten, die es noch nicht gibt', () => {
    const state = createKeyboard();
    expect(pressKey(state, 'R', now).state).toBe(state);
  });

  it('gibt jeder Taste ihre eigene Abklingzeit', () => {
    let { state } = pressKey(withUpgrades('secondKey'), 'E', now);
    ({ state } = pressKey(state, 'R', now + 2000));
    expect(cooldownLeft(state, 'E', now + 2000)).toBe(3000);
    expect(cooldownLeft(state, 'R', now + 2000)).toBe(5000);
  });
});

describe('Kabel', () => {
  it('bringt erst Geld, wenn es eingesteckt ist', () => {
    const loose = createUnplugged();
    expect(pressKey(loose, 'E', now)).toEqual({ state: loose, events: [] });
    expect(pressKey(plugIn(loose), 'E', now).state.money).toBe(1);
  });

  it('hält auch die Automatik an, bis es steckt', () => {
    const loose = { ...withUpgrades('autoPress'), pluggedIn: false, autoAt: [now] };
    expect(runAutomation(loose, now + 1).events).toEqual([]);
    expect(runAutomation(plugIn(loose), now + 1).events).toHaveLength(1);
  });

  it('ist mit der kabellosen Tastatur nicht mehr nötig', () => {
    expect(pressKey({ ...withUpgrades('wireless'), pluggedIn: false }, 'E', now).events).toHaveLength(1);
  });
});

describe('Wirkung der Upgrades', () => {
  it('erhöht Geld pro Klick und kürzt die Abklingzeit genau wie in den Daten', () => {
    for (const { id, clickBonus = 0, cooldownCut = 0 } of keyboardUpgrades) {
      const state = withUpgrades(id);
      const base = baseReward + (id === 'moreMoney' ? rewardPerLevel : 0);
      expect(rewardPerPress(state), id).toBe(roundMoney(base * (1 + clickBonus)));
      expect(cooldownMs(state), id).toBe(Math.round(5000 * (1 - cooldownCut)));
    }
  });

  it('taktile und optische Schalter zahlen jeden 10. und 20. Klick mehr', () => {
    const rewards = (presses: number, ...upgrades: UpgradeId[]) =>
      pressKey({ ...withUpgrades(...upgrades), presses }, 'E', now).events[0]?.reward;
    expect(rewards(8, 'tactileSwitches')).toBe(baseReward);
    expect(rewards(9, 'tactileSwitches')).toBe(baseReward * 2);
    expect(rewards(9, 'opticalSwitches')).toBe(baseReward);
    expect(rewards(19, 'opticalSwitches')).toBe(baseReward * 3);
    expect(rewards(19, 'tactileSwitches', 'opticalSwitches')).toBe(baseReward * 6);
  });

  it('Doppelklick trifft in etwa jedem zehnten Fall', () => {
    let state = withUpgrades('doubleClick');
    let doubled = 0;
    for (let index = 0; index < 5000; index += 1) {
      const result = pressKey(state, 'E', now + index * 5000);
      doubled += result.events[0]?.special ? 1 : 0;
      state = result.state;
    }
    expect(doubled / 5000).toBeCloseTo(0.1, 1);
    expect(doubled).toBeGreaterThan(400);
  });

  it('Multitouch und Makro drücken die nächsten bereiten Tasten mit', () => {
    const pressed = (...upgrades: UpgradeId[]) =>
      pressKey(withUpgrades('secondKey', 'keyGroup', ...upgrades), 'E', now).events.map(({ key }) => key);
    expect(pressed()).toEqual(['E']);
    expect(pressed('multitouch')).toHaveLength(2);
    expect(pressed('multitouch')[1]).toMatch(/[R4]/);
    expect(pressed('multitouch', 'macro').sort()).toEqual(['4', '5', 'E', 'R', 'T']);
  });

  it('Automatik drückt eine, später zehn Tasten alle zehn Sekunden', () => {
    const one = withUpgrades('secondKey', 'keyGroup', 'numberRow', 'autoPress');
    expect(autoKeys(one)).toEqual(['E']);
    let { state } = runAutomation(one, now);
    expect(state.money).toBe(0);
    ({ state } = runAutomation(state, now + 10_000));
    expect(state.money).toBe(baseReward);
    ({ state } = runAutomation(state, now + 60_000));
    expect(state.money).toBe(baseReward * 6);
    expect(state.presses).toBe(0);

    const many = { ...one, upgrades: { ...one.upgrades, fullAuto: 1 } };
    ({ state } = runAutomation(many, now));
    expect(runAutomation(state, now + 10_000).state.money).toBe(baseReward * 10);
  });

  it('Automatik wartet, bis eine geklickte Taste wieder bereit ist', () => {
    let { state } = runAutomation(withUpgrades('autoPress'), now);
    ({ state } = pressKey(state, 'E', now + 9000));
    expect(runAutomation(state, now + 10_000).events).toEqual([]);
    expect(runAutomation(state, now + 14_000).events).toMatchObject([{ kind: 'auto', at: now + 14_000 }]);
  });

  it('intelligente Tasten belohnen Ausruhen', () => {
    const { state } = pressKey(withUpgrades('smartKeys'), 'E', now);
    expect(isRested(state, 'E', now + 14_999)).toBe(false);
    expect(pressKey(state, 'E', now + 15_000).events[0]?.reward).toBe(baseReward * 1.5);
  });

  it('lernfähige Tasten werden mit der Zeit wertvoller, aber nicht endlos', () => {
    const state = withUpgrades('learning');
    state.keys.E = { pressedAt: 0, readyAt: 0, presses: 50 };
    expect(learnedBonus(state, 'E')).toBeCloseTo(0.1);
    expect(pressKey(state, 'E', now).events[0]?.reward).toBe(1.1);
    state.keys.E.presses = 100_000;
    expect(learnedBonus(state, 'E')).toBe(0.5);
  });

  it('Kombinationen zahlen nach der letzten Taste und würfeln neu', () => {
    let state = { ...withUpgrades('secondKey', 'keyGroup', 'smartKeys'), money: 1e9 };
    state = buyUpgrade(state, 'combos');
    const keys = state.combo?.keys ?? [];
    expect(new Set(keys).size).toBe(3);
    const events = keys.flatMap((key, index) => {
      const result = pressKey(state, key, now + index);
      state = result.state;
      return result.events;
    });
    expect(events.filter(({ kind }) => kind === 'combo')).toMatchObject([
      { reward: baseReward * keyboardConfig.combo.rewardFactor },
    ]);
    expect(state.combo?.progress).toBe(0);
    expect(state.combo?.keys).not.toBe(keys);
  });
});

describe('Skilltree', () => {
  it('hat 42 Upgrades in sieben Zweigen mit steigenden Preisen je Stufe', () => {
    expect(keyboardUpgrades).toHaveLength(42);
    expect(new Set(keyboardUpgrades.map(({ branch }) => branch))).toEqual(new Set(['trunk', ...branches]));
    for (const { id, costs } of keyboardUpgrades) {
      expect(costs.length, id).toBeGreaterThan(0);
      expect([...costs].sort((a, b) => a - b), id).toEqual(costs);
    }
  });

  it('kennt nur vorhandene Voraussetzungen, und die sind billiger', () => {
    for (const { id, requires, costs } of keyboardUpgrades) {
      for (const required of requires) {
        expect(findUpgrade(required).costs[0], `${id} braucht ${required}`).toBeLessThan(costs[0] ?? 0);
      }
    }
  });

  it('sperrt jedes Upgrade, solange eine Voraussetzung fehlt', () => {
    for (const { id, requires } of keyboardUpgrades) {
      const complete = { ...withUpgrades(...requires), money: 1e9 };
      expect(upgradeStatus(complete, id), id).toBe('available');
      for (const missing of requires) {
        const state = { ...withUpgrades(...requires.filter((other) => other !== missing)), money: 1e9 };
        expect(upgradeStatus(state, id), `${id} ohne ${missing}`).toBe('locked');
        expect(buyUpgrade(state, id)).toBe(state);
      }
    }
  });

  it('verlangt genau den Preis', () => {
    for (const { id, requires } of keyboardUpgrades) {
      const cost = nextCost(createKeyboard(), id) ?? 0;
      const poor = { ...withUpgrades(...requires), money: cost - 1 };
      expect(buyUpgrade(poor, id), id).toBe(poor);
      const bought = buyUpgrade({ ...poor, money: cost }, id);
      expect(bought.money, id).toBe(0);
      expect(hasUpgrade(bought, id), id).toBe(true);
    }
  });

  it('hört bei der höchsten Stufe auf', () => {
    let state = { ...createKeyboard(), money: 1e9 };
    for (let level = 0; level < 3; level += 1) state = buyUpgrade(state, 'moreMoney');
    expect(rewardPerPress(state)).toBe(baseReward + 3 * rewardPerLevel);
    expect(upgradeStatus(state, 'moreMoney')).toBe('maxed');
    expect(buyUpgrade(state, 'moreMoney')).toBe(state);
  });

  it('kauft mit unendlich Geld, ohne das echte Geld anzutasten', () => {
    const bought = buyUpgrade({ ...createKeyboard(), money: 3 }, 'secondKey', true);
    expect(bought.money).toBe(3);
    expect(ids(bought)).toHaveLength(2);
  });

  it('lässt am Anfang mehrere Zweige zur Wahl', () => {
    const open = keyboardUpgrades.filter(({ id }) => upgradeStatus({ ...createKeyboard(), money: 1e9 }, id) === 'available');
    expect(new Set(open.map(({ branch }) => branch)).size).toBeGreaterThanOrEqual(5);
  });

  it('macht das erste Upgrade nach vier Klicks bezahlbar', () => {
    let state = createKeyboard();
    for (let index = 0; index < 4; index += 1) {
      state = pressKey(state, 'E', now + index * 5000).state;
    }
    expect(state.money).toBe(4);
    expect(upgradeStatus(state, 'moreMoney')).toBe('available');
  });

  it('schaltet am Anfang zügig frei', () => {
    const purchases = simulatePlay(1000, 600);
    expect(purchases[4]?.at).toBeLessThan(150);
    expect(purchases.length).toBeGreaterThanOrEqual(12);
  });

  it('dauert mit einem Klick pro Sekunde ungefähr zwei Stunden', () => {
    const purchases = simulatePlay(1000, 4 * 3600);
    expect(purchases).toHaveLength(44);
    const end = purchases.at(-1);
    expect(end?.id).toBe('ultimate');
    expect(end?.at).toBeGreaterThan(1.75 * 3600);
    expect(end?.at).toBeLessThan(2.25 * 3600);
  });
});

describe('achievements', () => {
  const doneIds = (state: KeyboardState) =>
    achievements(state).filter((entry) => entry.done).map((entry) => entry.id);

  it('erkennt erreichte Ziele', () => {
    expect(doneIds(createKeyboard())).toEqual([]);
    expect(doneIds(pressKey(createKeyboard(), 'E', now).state)).toEqual(['firstPress']);
    const all = createKeyboard();
    for (const { id, costs } of keyboardUpgrades) all.upgrades[id] = costs.length;
    expect(doneIds(all)).toEqual(['secondKey', 'allUpgrades']);
  });
});
