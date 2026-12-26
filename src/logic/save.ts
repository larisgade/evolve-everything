import { cubeConfig } from '../data/cube';
import { keyboardConfig } from '../data/keyboard';
import { createCube, cubeShop, cubeSize, rescramble, stickersAfter, turnCooldownMs, type CubeState } from './cube';
import { isSolved, type Turn } from './cubeStickers';
import { createKeyboard, ownedKeys, readKeyboardLevels, withNewCombo, type KeyboardState } from './keyboard';
import { roundMoney } from './shop';

/**
 * Bei jeder Änderung am Format erhöhen und alte Stände in `parseSave` umwandeln.
 * Ausnahme: Version 1 (Skilltree mit drei Upgrades) beginnt auf Wunsch des Nutzers neu.
 */
export const saveVersion = 4;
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

/** Die Spielstände aller Objekte. */
export interface Progress {
  keyboard: KeyboardState;
  cube: CubeState;
}

export function serializeSave({ keyboard, cube }: Progress): string {
  const { autoAt: _keyboardAutoAt, ...savedKeyboard } = keyboard;
  const { autoAt: _cubeAutoAt, stickers: _stickers, pausedUntil: _pausedUntil, ...savedCube } = cube;
  return JSON.stringify({
    version: saveVersion,
    objects: { keyboard: savedKeyboard, cube: savedCube },
  });
}

const readableVersions: readonly unknown[] = [2, 3, saveVersion];

/**
 * Liest einen Spielstand. `undefined` heißt: nicht lesbar oder aus einer unbekannten Version.
 * Den Zauberwürfel gibt es seit Version 4, in älteren Ständen beginnt er neu.
 */
export function parseSave(text: string, now: number): Progress | undefined {
  const data = parseObject(text);
  if (!data || !readableVersions.includes(data.version) || !isObject(data.objects) || !isObject(data.objects.keyboard)) {
    return undefined;
  }
  return {
    // Version 2 rechnete mit zehnmal so hohen Beträgen und kannte das Einstecken noch nicht.
    keyboard: readKeyboard(data.objects.keyboard, now, data.version === 2 ? 10 : 1),
    cube: isObject(data.objects.cube) ? readCube(data.objects.cube, now) : createCube(Math.floor(now)),
  };
}

function readCube(saved: Json, now: number): CubeState {
  const upgrades = cubeShop.readLevels(isObject(saved.upgrades) ? saved.upgrades : {});
  const size = cubeSize({ upgrades });
  const seed = toCount(saved.seed) || 1;
  const state: CubeState = {
    ...createCube(seed),
    seed,
    money: toMoney(saved.money),
    totalEarned: toMoney(saved.totalEarned),
    turns: toCount(saved.turns),
    solves: toCount(saved.solves),
    upgrades,
    turnedAt: Math.min(toTime(saved.turnedAt), now),
    solverReadyAt: Math.min(toTime(saved.solverReadyAt), now + cubeConfig.solverMs),
  };
  state.readyAt = Math.min(toTime(saved.readyAt), now + turnCooldownMs(state));
  const turns = Array.isArray(saved.openTurns) ? saved.openTurns.filter((turn) => isTurn(turn, size)) : [];
  const stickers = stickersAfter(size, turns.slice(0, cubeConfig.maxOpenTurns));
  // Passt die Verdrehung nicht, etwa nach einer Änderung an den Größen, wird neu gemischt.
  return isSolved(stickers, size) || turns.length > cubeConfig.maxOpenTurns
    ? rescramble(state, now).state
    : { ...state, openTurns: turns, stickers };
}

function isTurn(value: unknown, size: number): value is Turn {
  if (!isObject(value)) {
    return false;
  }
  const { axis, from, to, quarters } = value;
  return (
    [0, 1, 2].includes(axis as number) &&
    [1, 2, 3].includes(quarters as number) &&
    Number.isInteger(from) &&
    Number.isInteger(to) &&
    (from as number) >= 0 &&
    (from as number) <= (to as number) &&
    (to as number) < size
  );
}

function readKeyboard(saved: Json, now: number, divisor: number): KeyboardState {
  const state = createKeyboard(toCount(saved.seed) || 1);
  state.money = roundMoney(toMoney(saved.money) / divisor);
  state.totalEarned = roundMoney(toMoney(saved.totalEarned) / divisor);
  state.pluggedIn = saved.pluggedIn === true;
  state.presses = toCount(saved.presses);
  state.upgrades = readKeyboardLevels(isObject(saved.upgrades) ? saved.upgrades : {});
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
