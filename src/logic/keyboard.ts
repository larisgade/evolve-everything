import {
  achievementGoals,
  keyboardConfig,
  keyboardUpgrades,
  type UpgradeDefinition,
  type UpgradeId,
} from '../data/keyboard';

export interface KeyboardState {
  money: number;
  totalEarned: number;
  presses: number;
  /** Gekaufte Stufe je Upgrade. Fehlt ein Eintrag, ist die Stufe 0. */
  upgrades: Partial<Record<UpgradeId, number>>;
  /** Zeitpunkt je Taste (Millisekunden seit 1970), ab dem sie wieder bereit ist. */
  readyAt: number[];
}

export type UpgradeStatus = 'planned' | 'locked' | 'tooExpensive' | 'available' | 'maxed';

export function createKeyboard(): KeyboardState {
  return { money: 0, totalEarned: 0, presses: 0, upgrades: {}, readyAt: [] };
}

export function upgradeLevel(state: KeyboardState, id: UpgradeId): number {
  return state.upgrades[id] ?? 0;
}

export function rewardPerPress(state: KeyboardState): number {
  return keyboardConfig.baseReward + upgradeLevel(state, 'moreMoney') * keyboardConfig.rewardPerLevel;
}

export function keyCount(state: KeyboardState): number {
  return keyboardConfig.baseKeyCount + upgradeLevel(state, 'secondKey');
}

export function cooldownLeft(state: KeyboardState, key: number, now: number): number {
  return Math.max(0, (state.readyAt[key] ?? 0) - now);
}

/** Drückt eine Taste. Ist sie nicht vorhanden oder nicht bereit, kommt derselbe Zustand zurück. */
export function pressKey(state: KeyboardState, key: number, now: number): KeyboardState {
  const count = keyCount(state);
  if (!Number.isInteger(key) || key < 0 || key >= count || cooldownLeft(state, key, now) > 0) {
    return state;
  }
  const reward = rewardPerPress(state);
  const readyAt = Array.from({ length: count }, (_, index) => state.readyAt[index] ?? 0);
  readyAt[key] = now + keyboardConfig.cooldownMs;
  return {
    ...state,
    money: state.money + reward,
    totalEarned: state.totalEarned + reward,
    presses: state.presses + 1,
    readyAt,
  };
}

function findUpgrade(id: UpgradeId): UpgradeDefinition {
  const upgrade = keyboardUpgrades.find((entry) => entry.id === id);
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
  const upgrade = findUpgrade(id);
  if (upgrade.costs.length === 0) {
    return 'planned';
  }
  const cost = nextCost(state, id);
  if (cost === undefined) {
    return 'maxed';
  }
  if (upgrade.requires.some((required) => upgradeLevel(state, required) === 0)) {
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
  return {
    ...state,
    money: unlimitedMoney ? state.money : state.money - cost,
    upgrades: { ...state.upgrades, [id]: upgradeLevel(state, id) + 1 },
  };
}

export type AchievementId = 'firstPress' | 'saver' | 'secondKey' | 'diligent' | 'allUpgrades';

export interface Achievement {
  id: AchievementId;
  current: number;
  goal: number;
  done: boolean;
}

/** Gekaufte und insgesamt kaufbare Upgrade-Stufen. */
export function upgradeProgress(state: KeyboardState): { bought: number; total: number } {
  return {
    bought: keyboardUpgrades.reduce((sum, { id }) => sum + upgradeLevel(state, id), 0),
    total: keyboardUpgrades.reduce((sum, { costs }) => sum + costs.length, 0),
  };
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
