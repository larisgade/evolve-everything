import { createCube } from '../logic/cube';
import { createKeyboard } from '../logic/keyboard';
import {
  defaultSettings,
  parseSave,
  parseSettings,
  serializeSave,
  serializeSettings,
  type Progress,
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

export interface LoadedProgress {
  progress: Progress;
  /** Ein vorhandener Stand passt nicht mehr, das Spiel beginnt von vorn. */
  restarted: boolean;
}

export function newProgress(now: number): Progress {
  const seed = Math.floor(now);
  return { keyboard: createKeyboard(seed), cube: createCube(seed) };
}

export function loadProgress(now: number): LoadedProgress {
  const text = read(saveKey);
  if (text === null) {
    return { progress: newProgress(now), restarted: false };
  }
  const progress = parseSave(text, now);
  if (!progress) {
    // Einen Stand, den wir nicht lesen können, aufheben statt überschreiben.
    write(backupKey, text);
    return { progress: newProgress(now), restarted: true };
  }
  return { progress, restarted: false };
}

export function saveProgress(progress: Progress): boolean {
  return write(saveKey, serializeSave(progress));
}

export function loadSettings(): Settings {
  const text = read(settingsKey);
  return text === null ? defaultSettings : parseSettings(text);
}

export function saveSettings(settings: Settings): boolean {
  return write(settingsKey, serializeSettings(settings));
}
