import { keyboardConfig, keyboardUpgrades } from '../data/keyboard';
import { createKeyboard, keyCount, type KeyboardState } from './keyboard';

/** Bei jeder Änderung am Format erhöhen und alte Stände in `parseSave` umwandeln. */
export const saveVersion = 1;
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

export function serializeSave(keyboard: KeyboardState): string {
  return JSON.stringify({ version: saveVersion, objects: { keyboard } });
}

/** Liest einen Spielstand. `undefined` heißt: nicht lesbar oder aus einer unbekannten Version. */
export function parseSave(text: string, now: number): KeyboardState | undefined {
  const data = parseObject(text);
  if (data?.version !== saveVersion || !isObject(data.objects) || !isObject(data.objects.keyboard)) {
    return undefined;
  }
  const saved = data.objects.keyboard;
  const state = createKeyboard();
  state.money = toCount(saved.money);
  state.totalEarned = toCount(saved.totalEarned);
  state.presses = toCount(saved.presses);
  const levels = isObject(saved.upgrades) ? saved.upgrades : {};
  for (const { id, costs } of keyboardUpgrades) {
    const level = Math.min(toCount(levels[id]), costs.length);
    if (level > 0) {
      state.upgrades[id] = level;
    }
  }
  // Wurde die Uhr zurückgestellt, wartet eine Taste höchstens eine volle Abklingzeit.
  const latest = now + keyboardConfig.cooldownMs;
  const readyAt = Array.isArray(saved.readyAt) ? saved.readyAt : [];
  state.readyAt = Array.from({ length: keyCount(state) }, (_, index) => {
    const value: unknown = readyAt[index];
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(value, latest) : 0;
  });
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
