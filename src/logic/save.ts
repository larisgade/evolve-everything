import { keyboardConfig, keyboardUpgrades } from '../data/keyboard';
import { createKeyboard, ownedKeys, roundMoney, withNewCombo, type KeyboardState } from './keyboard';

/**
 * Bei jeder Änderung am Format erhöhen und alte Stände in `parseSave` umwandeln.
 * Ausnahme: Version 1 (Skilltree mit drei Upgrades) beginnt auf Wunsch des Nutzers neu.
 */
export const saveVersion = 3;
export const settingsVersion = 1;

export interface Settings {
  language: 'de' | 'en';
  theme: 'light' | 'dark';
  /** Testschalter: Upgrades kosten nichts. */
  unlimitedMoney: boolean;
}

export const defaultSettings: Settings = {
  language: 'de',
  theme: 'light',
  unlimitedMoney: false,
};

type Json = Record<string, unknown>;

function parseObject(text: string): Json | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function toMoney(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? roundMoney(value) : 0;
}

function toTime(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

export function serializeSave(keyboard: KeyboardState): string {
  const { autoAt: _, ...saved } = keyboard;
  return JSON.stringify({ version: saveVersion, objects: { keyboard: saved } });
}

/** Liest einen Spielstand. `undefined` heißt: nicht lesbar oder aus einer unbekannten Version. */
export function parseSave(text: string, now: number): KeyboardState | undefined {
  const data = parseObject(text);
  if ((data?.version !== saveVersion && data?.version !== 2) || !isObject(data.objects) || !isObject(data.objects.keyboard)) {
    return undefined;
  }
  const saved = data.objects.keyboard;
  const state = createKeyboard(toCount(saved.seed) || 1);
  // Version 2 rechnete mit zehnmal so hohen Beträgen und kannte das Einstecken noch nicht.
  const divisor = data.version === 2 ? 10 : 1;
  state.money = roundMoney(toMoney(saved.money) / divisor);
  state.totalEarned = roundMoney(toMoney(saved.totalEarned) / divisor);
  state.pluggedIn = saved.pluggedIn === true;
  state.presses = toCount(saved.presses);
  const levels = isObject(saved.upgrades) ? saved.upgrades : {};
  for (const { id, costs } of keyboardUpgrades) {
    const level = Math.min(toCount(levels[id]), costs.length);
    if (level > 0) {
      state.upgrades[id] = level;
    }
  }
  const keys = isObject(saved.keys) ? saved.keys : {};
  const owned = ownedKeys(state).map(({ id }) => id);
  for (const id of owned) {
    const key = keys[id];
    if (isObject(key)) {
      // Wurde die Uhr zurückgestellt, wartet eine Taste höchstens eine volle Abklingzeit.
      const readyAt = Math.min(toTime(key.readyAt), now + keyboardConfig.cooldownMs);
      const pressedAt = Math.min(toTime(key.pressedAt), now);
      state.keys[id] = { readyAt, pressedAt, presses: toCount(key.presses) };
    }
  }
  const combo = isObject(saved.combo) ? saved.combo : {};
  if (
    state.upgrades.combos &&
    Array.isArray(combo.keys) &&
    combo.keys.length === keyboardConfig.combo.length &&
    combo.keys.every((key: unknown) => typeof key === 'string' && owned.includes(key))
  ) {
    const progress = Math.min(toCount(combo.progress), combo.keys.length - 1);
    state.combo = { keys: combo.keys as string[], progress };
  } else if (state.upgrades.combos) {
    return withNewCombo(state);
  }
  return state;
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify({ version: settingsVersion, ...settings });
}

export function parseSettings(text: string): Settings {
  const data = parseObject(text);
  return {
    language: data?.language === 'en' ? 'en' : defaultSettings.language,
    theme: data?.theme === 'dark' ? 'dark' : defaultSettings.theme,
    unlimitedMoney: data?.unlimitedMoney === true,
  };
}
