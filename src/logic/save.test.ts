import { describe, expect, it } from 'vitest';
import { keyboardConfig } from '../data/keyboard';
import { buyUpgrade, cooldownLeft, createKeyboard, pressKey } from './keyboard';
import { defaultSettings, parseSave, parseSettings, serializeSave, serializeSettings } from './save';

const now = 1_000_000;

describe('Spielstand', () => {
  it('übersteht Speichern und Laden samt laufender Abklingzeit', () => {
    const bought = buyUpgrade({ ...createKeyboard(), money: 100 }, 'secondKey');
    const state = pressKey(bought, 1, now);
    expect(parseSave(serializeSave(state), now + 1000)).toEqual(state);
  });

  it('lehnt kaputte und unbekannte Stände ab', () => {
    for (const text of ['', 'kaputt', 'null', '[]', '{"version":1}', '{"version":99,"objects":{"keyboard":{}}}']) {
      expect(parseSave(text, now)).toBeUndefined();
    }
  });

  it('ersetzt ungültige Werte', () => {
    const keyboard = { money: -5, totalEarned: 'x', upgrades: { moreMoney: 99, secondKey: 1 }, readyAt: [null] };
    const state = parseSave(JSON.stringify({ version: 1, objects: { keyboard } }), now);
    expect(state).toEqual({
      money: 0, totalEarned: 0, presses: 0, upgrades: { moreMoney: 3, secondKey: 1 }, readyAt: [0, 0],
    });
  });

  it('wartet nach einer zurückgestellten Uhr höchstens eine Abklingzeit', () => {
    const text = serializeSave(pressKey(createKeyboard(), 0, now + 1e9));
    const state = parseSave(text, now);
    expect(state && cooldownLeft(state, 0, now)).toBe(keyboardConfig.cooldownMs);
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
