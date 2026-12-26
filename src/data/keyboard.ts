/** Balancing-Werte der Tastatur. Zum Ausprobieren hier Zahlen ändern. */
export const keyboardConfig = {
  /** Abklingzeit einer Taste in Millisekunden. */
  cooldownMs: 5000,
  /** Geld pro Klick ohne Upgrades. */
  baseReward: 1,
  /** Zusätzliches Geld pro Klick je Stufe von „Mehr Geld“. */
  rewardPerLevel: 1,
  baseKeyCount: 1,
};

export type UpgradeId = 'moreMoney' | 'secondKey' | 'future';

export interface UpgradeDefinition {
  id: UpgradeId;
  /** Preis je Stufe. Eine leere Liste heißt: geplant, noch nicht kaufbar. */
  costs: readonly number[];
  /** Davon muss jeweils mindestens eine Stufe gekauft sein. Bestimmt auch die Linien im Skilltree. */
  requires: readonly UpgradeId[];
}

export const keyboardUpgrades: readonly UpgradeDefinition[] = [
  { id: 'moreMoney', costs: [5, 20, 50], requires: [] },
  { id: 'secondKey', costs: [15], requires: [] },
  { id: 'future', costs: [], requires: ['moreMoney', 'secondKey'] },
];

/** Zielwerte der Errungenschaften. */
export const achievementGoals = {
  firstPress: 1,
  saver: 50,
  diligent: 50,
};
