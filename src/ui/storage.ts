import { createKeyboard, type KeyboardState } from '../logic/keyboard';
import {
  defaultSettings,
  parseSave,
  parseSettings,
  serializeSave,
  serializeSettings,
  type Settings,
} from '../logic/save';

// Alles bleibt im Browser des Spielers (localStorage), nichts wird übertragen.
const saveKey = 'evolve-everything/save';
const backupKey = 'evolve-everything/save-backup';
const settingsKey = 'evolve-everything/settings';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Liefert `false`, wenn der Browser das Speichern nicht zulässt. */
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export interface LoadedKeyboard {
  keyboard: KeyboardState;
  /** Ein vorhandener Stand passt nicht mehr, das Spiel beginnt von vorn. */
  restarted: boolean;
}

export function loadKeyboard(now: number): LoadedKeyboard {
  const text = read(saveKey);
  if (text === null) {
    return { keyboard: createKeyboard(Math.floor(now)), restarted: false };
  }
  const state = parseSave(text, now);
  if (!state) {
    // Einen Stand, den wir nicht lesen können, aufheben statt überschreiben.
    write(backupKey, text);
    return { keyboard: createKeyboard(Math.floor(now)), restarted: true };
  }
  return { keyboard: state, restarted: false };
}

export function saveKeyboard(state: KeyboardState): boolean {
  return write(saveKey, serializeSave(state));
}

export function loadSettings(): Settings {
  const text = read(settingsKey);
  return text === null ? defaultSettings : parseSettings(text);
}

export function saveSettings(settings: Settings): boolean {
  return write(settingsKey, serializeSettings(settings));
}
