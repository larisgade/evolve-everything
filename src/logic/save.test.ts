import { describe, expect, it } from 'vitest';
import { keyboardConfig } from '../data/keyboard';
import { buyUpgrade, cooldownLeft, createKeyboard, pressKey, type KeyboardState } from './keyboard';
import { cubeShop, createCube, solvingTurn, turnCube } from './cube';
import { defaultSettings, parseSave, parseSettings, serializeSave, serializeSettings } from './save';

const now = 1_000_000;
const cube = createCube(3);
/** Nur die Tastatur, wie sie nach Speichern und Laden aussieht. */
const reloadKeyboard = (keyboard: KeyboardState, at: number) => parseSave(serializeSave({ keyboard, cube }), at)?.keyboard;

describe('Spielstand', () => {
  it('übersteht Speichern und Laden samt laufender Abklingzeit und Kombination', () => {
    const start = { ...createKeyboard(5), pluggedIn: true, money: 1e6 + 0.3, autoAt: [now] };
    start.upgrades = { secondKey: 1, keyGroup: 1, smartKeys: 1 };
    const { state } = pressKey(buyUpgrade(start, 'combos'), 'R', now);
    expect(reloadKeyboard(state, now + 1000)).toEqual({ ...state, autoAt: [] });
  });

  it('lehnt kaputte und unbekannte Stände ab, auch die aus Version 1', () => {
    for (const text of [
      '', 'kaputt', 'null', '[]', '{"version":4}',
      '{"version":1,"objects":{"keyboard":{"money":5}}}',
      '{"version":99,"objects":{"keyboard":{}}}',
    ]) {
      expect(parseSave(text, now)).toBeUndefined();
    }
  });

  it('rechnet Beträge aus Version 2 um und behält die Upgrades', () => {
    const keyboard = { money: 1234, totalEarned: 5670, presses: 80, upgrades: { moreMoney: 2 } };
    expect(parseSave(JSON.stringify({ version: 2, objects: { keyboard } }), now)?.keyboard).toMatchObject({
      money: 123.4, totalEarned: 567, presses: 80, upgrades: { moreMoney: 2 }, pluggedIn: false,
    });
  });

  it('behält die Tastatur aus Version 3 und beginnt den Würfel neu', () => {
    const keyboard = { money: 77.7, totalEarned: 500, presses: 80, upgrades: { moreMoney: 2 }, pluggedIn: true };
    const progress = parseSave(JSON.stringify({ version: 3, objects: { keyboard } }), now);
    expect(progress?.keyboard).toMatchObject(keyboard);
    expect(progress?.cube).toMatchObject({ money: 0, turns: 0, upgrades: {} });
  });

  it('übersteht mit einem verdrehten Würfel Speichern und Laden', () => {
    let state = cubeShop.buyUpgrade({ ...cube, money: 100 }, 'size4');
    state = turnCube(state, { axis: 1, from: 2, to: 2, quarters: 1 }, now).state;
    const loaded = parseSave(serializeSave({ keyboard: createKeyboard(), cube: state }), now + 100)?.cube;
    expect(loaded).toEqual(state);
    expect(loaded && solvingTurn(loaded)).toEqual({ axis: 1, from: 2, to: 2, quarters: 3 });
  });

  it('mischt neu, wenn die Verdrehung kaputt ist, und behält den Rest', () => {
    const saved = { money: 12, upgrades: { size4: 1, unbekannt: 2 }, openTurns: [{ axis: 7 }, 'x', { axis: 0, from: 0, to: 9, quarters: 1 }] };
    const text = JSON.stringify({ version: 4, objects: { keyboard: {}, cube: saved } });
    const loaded = parseSave(text, now)?.cube;
    expect(loaded).toMatchObject({ money: 12, upgrades: { size4: 1 } });
    expect(loaded?.openTurns.length).toBeGreaterThan(0);
    expect(loaded?.stickers).toHaveLength(6 * 16);
  });

  it('ersetzt ungültige Werte', () => {
    const keyboard = {
      money: -5, totalEarned: 'x', upgrades: { moreMoney: 99, unbekannt: 1 },
      keys: { E: { readyAt: null, presses: 4 }, R: { readyAt: 1 }, Q: 7 }, combo: { keys: ['Q'] },
    };
    expect(parseSave(JSON.stringify({ version: 4, objects: { keyboard } }), now)?.keyboard).toEqual({
      money: 0, totalEarned: 0, presses: 0, upgrades: { moreMoney: 3 },
      keys: { E: { pressedAt: 0, readyAt: 0, presses: 4 } }, seed: 1, autoAt: [], pluggedIn: false,
    });
  });

  it('wartet nach einer zurückgestellten Uhr höchstens eine Abklingzeit', () => {
    const pressed = pressKey({ ...createKeyboard(), pluggedIn: true }, 'E', now + 1e9).state;
    const state = reloadKeyboard(pressed, now);
    expect(state && cooldownLeft(state, 'E', now)).toBe(keyboardConfig.cooldownMs);
  });
});

describe('Einstellungen', () => {
  it('überstehen Speichern und Laden', () => {
    const settings = { language: 'en', theme: 'dark', unlimitedMoney: true } as const;
    expect(parseSettings(serializeSettings(settings))).toEqual(settings);
  });

  it('aus der ersten Version bleiben gültig', () => {
    expect(parseSettings('{"version":1,"language":"en","theme":"dark"}')).toEqual({
      language: 'en', theme: 'dark', unlimitedMoney: false,
    });
  });

  it('fallen bei ungültigen Daten auf Deutsch und hell zurück', () => {
    expect(parseSettings('kaputt')).toEqual(defaultSettings);
    expect(parseSettings('{"language":"fr","theme":7}')).toEqual(defaultSettings);
  });
});
