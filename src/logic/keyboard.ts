import {
  achievementGoals,
  keyboardConfig,
  keyboardUpgrades,
  type UpgradeDefinition,
  type UpgradeId,
} from '../data/keyboard';
import { keyboardLayout, type KeyDefinition } from '../data/keyboardLayout';
import { createRandom } from './random';

export interface KeyState {
  /** Zeitpunkte in Millisekunden seit 1970. */
  pressedAt: number;
  readyAt: number;
  presses: number;
}

export interface Combo {
  keys: string[];
  /** So viele Tasten der Kombination sind schon gedrückt. */
  progress: number;
}

export interface KeyboardState {
  /** Geld ist immer auf eine Nachkommastelle gerundet, siehe `roundMoney`. */
  money: number;
  totalEarned: number;
  /** Klicks des Spielers, ohne Automatik und mitgedrückte Tasten. */
  presses: number;
  /** Gekaufte Stufe je Upgrade. Fehlt ein Eintrag, ist die Stufe 0. */
  upgrades: Partial<Record<UpgradeId, number>>;
  /** Tasten, die schon einmal gedrückt wurden. */
  keys: Record<string, KeyState>;
  combo?: Combo;
  /** Das Kabel steckt im Anschluss. Vorher bringt keine Taste Geld. */
  pluggedIn: boolean;
  /** Startwert für den nächsten Zufall, damit alles nachrechenbar bleibt. */
  seed: number;
  /** Nächster automatischer Anschlag je Automatik-Taste. Wird nicht gespeichert. */
  autoAt: number[];
}

/** Ein Anschlag, den die Oberfläche anzeigen soll. */
export interface PressEvent {
  key: string;
  at: number;
  reward: number;
  kind: 'click' | 'extra' | 'auto' | 'combo';
  /** Mehr als üblich, zum Beispiel jeder zehnte Klick. */
  special: boolean;
}

export interface PressResult {
  state: KeyboardState;
  events: PressEvent[];
}

export type UpgradeStatus = 'locked' | 'tooExpensive' | 'available' | 'maxed';

const upgradesById = new Map(keyboardUpgrades.map((upgrade) => [upgrade.id, upgrade]));

export function createKeyboard(seed = 1): KeyboardState {
  return {
    money: 0,
    totalEarned: 0,
    presses: 0,
    upgrades: {},
    keys: {},
    pluggedIn: false,
    seed,
    autoAt: [],
  };
}

/** Rundet auf Zehntel, damit auch +20 % auf 1 Geld etwas bringen und sich keine Rechenfehler sammeln. */
export function roundMoney(value: number): number {
  return Math.round(value * 10) / 10;
}

export function plugIn(state: KeyboardState): KeyboardState {
  return { ...state, pluggedIn: true };
}

/** Per Kabel oder kabellos verbunden. */
export function isConnected(state: KeyboardState): boolean {
  return state.pluggedIn || hasUpgrade(state, 'wireless');
}

export function upgradeLevel(state: KeyboardState, id: UpgradeId): number {
  return state.upgrades[id] ?? 0;
}

export function hasUpgrade(state: KeyboardState, id: UpgradeId): boolean {
  return upgradeLevel(state, id) > 0;
}

/** Vorhandene Tasten in der Reihenfolge, in der sie dazukamen. */
export function ownedKeys(state: KeyboardState): KeyDefinition[] {
  return keyboardLayout.filter(({ group }) => group === 'start' || hasUpgrade(state, group));
}

/** Geld pro Klick ohne Zufall und ohne Boni einzelner Tasten. */
export function rewardPerPress(state: KeyboardState): number {
  let reward =
    keyboardConfig.baseReward + upgradeLevel(state, 'moreMoney') * keyboardConfig.rewardPerLevel;
  for (const { id, clickBonus } of keyboardUpgrades) {
    if (clickBonus && hasUpgrade(state, id)) {
      reward *= 1 + clickBonus;
    }
  }
  return roundMoney(reward);
}

export function cooldownMs(state: KeyboardState): number {
  let cooldown = keyboardConfig.cooldownMs;
  for (const { id, cooldownCut } of keyboardUpgrades) {
    if (cooldownCut && hasUpgrade(state, id)) {
      cooldown *= 1 - cooldownCut;
    }
  }
  return Math.round(cooldown);
}

export function cooldownLeft(state: KeyboardState, key: string, now: number): number {
  return Math.max(0, (state.keys[key]?.readyAt ?? 0) - now);
}

/** Intelligente Tasten: Stand die Taste lange genug bereit? */
export function isRested(state: KeyboardState, key: string, now: number): boolean {
  return (
    hasUpgrade(state, 'smartKeys') &&
    now - (state.keys[key]?.readyAt ?? 0) >= keyboardConfig.rested.afterMs
  );
}

/** Lernfähige Tastatur: Bonus einer Taste, zum Beispiel 0.2 für 20 %. */
export function learnedBonus(state: KeyboardState, key: string): number {
  if (!hasUpgrade(state, 'learning')) {
    return 0;
  }
  const { pressesPerStep, bonusPerStep, maxBonus } = keyboardConfig.learning;
  const steps = Math.floor((state.keys[key]?.presses ?? 0) / pressesPerStep);
  return Math.min(maxBonus, steps * bonusPerStep);
}

/** Tasten, die von allein gedrückt werden. */
export function autoKeys(state: KeyboardState): string[] {
  let count = 0;
  if (hasUpgrade(state, 'fullAuto')) {
    count = keyboardConfig.fullAutoKeys;
  } else if (hasUpgrade(state, 'autoPress')) {
    count = keyboardConfig.autoKeys;
  }
  return ownedKeys(state)
    .slice(0, count)
    .map(({ id }) => id);
}

/** Löst eine bereite Taste aus, gutgeschrieben wird `factor` Mal ihr Wert. */
function trigger(
  { state, events }: PressResult,
  key: string,
  at: number,
  kind: PressEvent['kind'],
  factor: number,
): PressResult {
  const rested = isRested(state, key, at);
  const bonus = (1 + learnedBonus(state, key)) * (rested ? 1 + keyboardConfig.rested.bonus : 1);
  const reward = roundMoney(rewardPerPress(state) * bonus * factor);
  return {
    state: {
      ...state,
      money: roundMoney(state.money + reward),
      totalEarned: roundMoney(state.totalEarned + reward),
      keys: {
        ...state.keys,
        [key]: {
          pressedAt: at,
          readyAt: at + cooldownMs(state),
          presses: (state.keys[key]?.presses ?? 0) + 1,
        },
      },
    },
    events: [...events, { key, at, reward, kind, special: factor > 1 }],
  };
}

function nearestReadyKeys(state: KeyboardState, key: string, now: number, count: number): string[] {
  const keys = ownedKeys(state);
  const origin = keys.find(({ id }) => id === key);
  if (!origin || count === 0) {
    return [];
  }
  const distance = ({ x, width, row }: KeyDefinition): number =>
    Math.hypot(x + width / 2 - origin.x - origin.width / 2, row - origin.row);
  return keys
    .filter(({ id }) => id !== key && cooldownLeft(state, id, now) === 0)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, count)
    .map(({ id }) => id);
}

/** Klick des Spielers. Ohne Verbindung oder wenn die Taste nicht bereit ist, passiert nichts. */
export function pressKey(state: KeyboardState, key: string, now: number): PressResult {
  if (
    !isConnected(state) ||
    !ownedKeys(state).some(({ id }) => id === key) ||
    cooldownLeft(state, key, now) > 0
  ) {
    return { state, events: [] };
  }
  const presses = state.presses + 1;
  let factor = 1;
  if (hasUpgrade(state, 'tactileSwitches') && presses % keyboardConfig.tactile.every === 0) {
    factor *= keyboardConfig.tactile.factor;
  }
  if (hasUpgrade(state, 'opticalSwitches') && presses % keyboardConfig.optical.every === 0) {
    factor *= keyboardConfig.optical.factor;
  }
  let { seed } = state;
  if (hasUpgrade(state, 'doubleClick')) {
    if (createRandom(seed)() < keyboardConfig.doubleClickChance) {
      factor *= 2;
    }
    seed += 1;
  }

  let result: PressResult = { state: { ...state, presses, seed }, events: [] };
  result = trigger(result, key, now, 'click', factor);

  const extraKeys =
    (hasUpgrade(state, 'multitouch') ? keyboardConfig.multitouchKeys : 0) +
    (hasUpgrade(state, 'macro') ? keyboardConfig.macroKeys : 0);
  for (const extra of nearestReadyKeys(result.state, key, now, extraKeys)) {
    result = trigger(result, extra, now, 'extra', 1);
  }
  return advanceCombo(result, key, now);
}

function advanceCombo({ state, events }: PressResult, key: string, now: number): PressResult {
  const { combo } = state;
  if (!combo || combo.keys[combo.progress] !== key) {
    return { state, events };
  }
  const progress = combo.progress + 1;
  if (progress < combo.keys.length) {
    return { state: { ...state, combo: { ...combo, progress } }, events };
  }
  const reward = comboReward(state);
  return {
    state: withNewCombo({
      ...state,
      money: roundMoney(state.money + reward),
      totalEarned: roundMoney(state.totalEarned + reward),
    }),
    events: [...events, { key, at: now, reward, kind: 'combo', special: true }],
  };
}

/** Belohnung für eine vollständige Kombination. */
export function comboReward(state: KeyboardState): number {
  return roundMoney(rewardPerPress(state) * keyboardConfig.combo.rewardFactor);
}

/** Würfelt eine neue Kombination aus verschiedenen vorhandenen Tasten. */
export function withNewCombo(state: KeyboardState): KeyboardState {
  const random = createRandom(state.seed);
  const pool = ownedKeys(state).map(({ id }) => id);
  const keys: string[] = [];
  while (keys.length < keyboardConfig.combo.length && pool.length > 0) {
    keys.push(...pool.splice(Math.floor(random() * pool.length), 1));
  }
  return { ...state, seed: state.seed + 1, combo: { keys, progress: 0 } };
}

/** Holt alle automatischen Anschläge nach, die bis `now` fällig waren. */
export function runAutomation(state: KeyboardState, now: number): PressResult {
  const keys = autoKeys(state);
  if (keys.length === 0 || !isConnected(state)) {
    return { state, events: [] };
  }
  const { autoIntervalMs } = keyboardConfig;
  let result: PressResult = { state, events: [] };
  const autoAt = keys.map((key, index) => {
    // Neue Tasten beginnen versetzt, damit nicht alle auf einmal anschlagen.
    let due = state.autoAt[index] ?? now + (autoIntervalMs * (index + 1)) / keys.length;
    while (due <= now) {
      const at = Math.max(due, result.state.keys[key]?.readyAt ?? 0);
      if (at > now) {
        due = at;
        break;
      }
      result = trigger(result, key, at, 'auto', 1);
      due = at + autoIntervalMs;
    }
    return due;
  });
  const changed = autoAt.some((due, index) => due !== state.autoAt[index]);
  return changed ? { ...result, state: { ...result.state, autoAt } } : result;
}

export function findUpgrade(id: UpgradeId): UpgradeDefinition {
  const upgrade = upgradesById.get(id);
  if (!upgrade) {
    throw new Error(`Unbekanntes Upgrade: ${id}`);
  }
  return upgrade;
}

/** Preis der nächsten Stufe, oder `undefined`, wenn es keine gibt. */
export function nextCost(state: KeyboardState, id: UpgradeId): number | undefined {
  return findUpgrade(id).costs[upgradeLevel(state, id)];
}

/** Mit `unlimitedMoney` (Testschalter) ist nie etwas zu teuer. */
export function upgradeStatus(
  state: KeyboardState,
  id: UpgradeId,
  unlimitedMoney = false,
): UpgradeStatus {
  const cost = nextCost(state, id);
  if (cost === undefined) {
    return 'maxed';
  }
  if (findUpgrade(id).requires.some((required) => !hasUpgrade(state, required))) {
    return 'locked';
  }
  return unlimitedMoney || state.money >= cost ? 'available' : 'tooExpensive';
}

/**
 * Kauft die nächste Stufe. Geht das nicht, kommt derselbe Zustand zurück.
 * Mit `unlimitedMoney` bleibt das echte Geld unangetastet.
 */
export function buyUpgrade(
  state: KeyboardState,
  id: UpgradeId,
  unlimitedMoney = false,
): KeyboardState {
  const cost = nextCost(state, id);
  if (cost === undefined || upgradeStatus(state, id, unlimitedMoney) !== 'available') {
    return state;
  }
  const bought = {
    ...state,
    money: unlimitedMoney ? state.money : roundMoney(state.money - cost),
    upgrades: { ...state.upgrades, [id]: upgradeLevel(state, id) + 1 },
  };
  return id === 'combos' ? withNewCombo(bought) : bought;
}

/** Zahl der Upgrades, die gerade gekauft werden können. */
export function availableUpgrades(state: KeyboardState, unlimitedMoney = false): number {
  return keyboardUpgrades.filter(({ id }) => upgradeStatus(state, id, unlimitedMoney) === 'available')
    .length;
}

/** Gekaufte und insgesamt kaufbare Upgrade-Stufen. */
export function upgradeProgress(state: KeyboardState): { bought: number; total: number } {
  return {
    bought: keyboardUpgrades.reduce((sum, { id }) => sum + upgradeLevel(state, id), 0),
    total: keyboardUpgrades.reduce((sum, { costs }) => sum + costs.length, 0),
  };
}

export type AchievementId = 'firstPress' | 'saver' | 'secondKey' | 'diligent' | 'allUpgrades';

export interface Achievement {
  id: AchievementId;
  current: number;
  goal: number;
  done: boolean;
}

/** Errungenschaften ergeben sich aus dem Spielstand und werden deshalb nicht extra gespeichert. */
export function achievements(state: KeyboardState): Achievement[] {
  const { bought, total } = upgradeProgress(state);
  const entries: [AchievementId, number, number][] = [
    ['firstPress', state.presses, achievementGoals.firstPress],
    ['saver', state.totalEarned, achievementGoals.saver],
    ['secondKey', upgradeLevel(state, 'secondKey'), 1],
    ['diligent', state.presses, achievementGoals.diligent],
    ['allUpgrades', bought, total],
  ];
  return entries.map(([id, value, goal]) => ({
    id,
    current: Math.min(value, goal),
    goal,
    done: value >= goal,
  }));
}
