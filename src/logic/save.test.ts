import { describe, expect, it } from 'vitest';
import { keyboardConfig } from '../data/keyboard';
import { buyUpgrade, cooldownLeft, createKeyboard, pressKey } from './keyboard';
import { defaultSettings, parseSave, parseSettings, serializeSave, serializeSettings } from './save';

const now = 1_000_000;

describe('Spielstand', () => {
  it('übersteht Speichern und Laden samt laufender Abklingzeit und Kombination', () => {
    const start = { ...createKeyboard(5), pluggedIn: true, money: 1e6 + 0.3, autoAt: [now] };
    start.upgrades = { secondKey: 1, keyGroup: 1, smartKeys: 1 };
    const { state } = pressKey(buyUpgrade(start, 'combos'), 'R', now);
    expect(parseSave(serializeSave(state), now + 1000)).toEqual({ ...state, autoAt: [] });
  });

  it('lehnt kaputte und unbekannte Stände ab, auch die aus Version 1', () => {
    for (const text of [
      '', 'kaputt', 'null', '[]', '{"version":3}',
      '{"version":1,"objects":{"keyboard":{"money":5}}}',
      '{"version":99,"objects":{"keyboard":{}}}',
    ]) {
      expect(parseSave(text, now)).toBeUndefined();
    }
  });

  it('rechnet Beträge aus Version 2 um und behält die Upgrades', () => {
    const keyboard = { money: 1234, totalEarned: 5670, presses: 80, upgrades: { moreMoney: 2 } };
    expect(parseSave(JSON.stringify({ version: 2, objects: { keyboard } }), now)).toMatchObject({
      money: 123.4, totalEarned: 567, presses: 80, upgrades: { moreMoney: 2 }, pluggedIn: false,
    });
  });

  it('ersetzt ungültige Werte', () => {
    const keyboard = {
      money: -5, totalEarned: 'x', upgrades: { moreMoney: 99, unbekannt: 1 },
      keys: { E: { readyAt: null, presses: 4 }, R: { readyAt: 1 }, Q: 7 }, combo: { keys: ['Q'] },
    };
    expect(parseSave(JSON.stringify({ version: 3, objects: { keyboard } }), now)).toEqual({
      money: 0, totalEarned: 0, presses: 0, upgrades: { moreMoney: 3 },
      keys: { E: { pressedAt: 0, readyAt: 0, presses: 4 } }, seed: 1, autoAt: [], pluggedIn: false,
    });
  });

  it('wartet nach einer zurückgestellten Uhr höchstens eine Abklingzeit', () => {
    const text = serializeSave(pressKey({ ...createKeyboard(), pluggedIn: true }, 'E', now + 1e9).state);
    const state = parseSave(text, now);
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
