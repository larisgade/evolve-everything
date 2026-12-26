/** Balancing-Werte der Tastatur. Zum Ausprobieren hier Zahlen ändern. */
export const keyboardConfig = {
  /** Abklingzeit einer Taste in Millisekunden. */
  cooldownMs: 5000,
  /** Geld pro Klick ohne Upgrades. */
  baseReward: 10,
  /** Zusätzliches Geld pro Klick je Stufe von „Mehr Geld“. */
  rewardPerLevel: 10,
  /** Taktile Schalter: Jeder wievielte Klick bringt wie viel. */
  tactile: { every: 10, factor: 2 },
  /** Optische Schalter. Trifft beides zusammen, gelten beide Faktoren. */
  optical: { every: 20, factor: 3 },
  /** Chance auf einen zweiten Ertrag durch „Doppelklick“. */
  doubleClickChance: 0.1,
  /** So viele bereite Nachbartasten werden mitgedrückt. */
  multitouchKeys: 1,
  macroKeys: 3,
  /** Automatik: Abstand der Anschläge und Zahl der Tasten. */
  autoIntervalMs: 10_000,
  autoKeys: 1,
  fullAutoKeys: 10,
  /** Intelligente Tasten: Bonus für eine Taste, die so lange bereit stand. */
  rested: { afterMs: 10_000, bonus: 0.5 },
  /** Lernfähige Tastatur: Bonus je so vielen Anschlägen einer Taste. */
  learning: { pressesPerStep: 5, bonusPerStep: 0.01, maxBonus: 0.5 },
  /** Kombinationen: Länge und Belohnung als Vielfaches eines Klicks. */
  combo: { length: 3, rewardFactor: 15 },
};

export const branches = ['keys', 'cable', 'case', 'switches', 'speed', 'lights', 'tech'] as const;
export type BranchId = (typeof branches)[number];

interface UpgradeData {
  /** Zweig im Skilltree. „Mehr Geld“ gehört zum Stamm. */
  branch: BranchId | 'trunk';
  /** Platz im Zweig: Spalte (0 bis 1) und Zeile. */
  slot: readonly [number, number];
  /** Preis je Stufe. */
  costs: readonly number[];
  /** Davon muss jeweils mindestens eine Stufe gekauft sein. */
  requires: readonly string[];
  /** 0.2 heißt: 20 % mehr Geld pro Klick. Mehrere Upgrades multiplizieren sich. */
  clickBonus?: number;
  /** 0.1 heißt: 10 % kürzere Abklingzeit. */
  cooldownCut?: number;
}

const upgradeData = {
  moreMoney: { branch: 'trunk', slot: [0, 0], costs: [50, 550, 4000], requires: [] },

  secondKey: { branch: 'keys', slot: [0.5, 0], costs: [140], requires: [] },
  keyGroup: { branch: 'keys', slot: [0.5, 1], costs: [900], requires: ['secondKey'] },
  numberRow: { branch: 'keys', slot: [0, 2], costs: [34_000], requires: ['keyGroup'] },
  letterRow: { branch: 'keys', slot: [1, 2], costs: [18_000], requires: ['keyGroup'] },
  fullLayout: { branch: 'keys', slot: [0.5, 3], costs: [200_000], requires: ['numberRow', 'letterRow'] },
  extraKeys: { branch: 'keys', slot: [0.5, 4], costs: [1_200_000], requires: ['fullLayout', 'reinforcedCase'] },

  betterConnection: { branch: 'cable', slot: [0.5, 0], costs: [400], requires: [], clickBonus: 0.2 },
  strongCable: { branch: 'cable', slot: [0, 1], costs: [3500], requires: ['betterConnection'], cooldownCut: 0.1 },
  fastConnection: { branch: 'cable', slot: [1, 1], costs: [10_000], requires: ['betterConnection'], clickBonus: 0.3 },
  radio: { branch: 'cable', slot: [0.5, 2], costs: [63_000], requires: ['strongCable', 'fastConnection'] },
  wireless: { branch: 'cable', slot: [0.5, 3], costs: [250_000], requires: ['radio', 'plasticCase'], clickBonus: 0.5 },

  plasticCase: { branch: 'case', slot: [0.5, 0], costs: [350], requires: [] },
  reinforcedCase: { branch: 'case', slot: [0, 1], costs: [6000], requires: ['plasticCase'], clickBonus: 0.2 },
  clearCover: { branch: 'case', slot: [1, 1], costs: [35_000], requires: ['plasticCase', 'firstLed'] },
  metalFrame: { branch: 'case', slot: [0, 2], costs: [70_000], requires: ['reinforcedCase'], clickBonus: 0.3 },
  aluminiumCase: { branch: 'case', slot: [0, 3], costs: [500_000], requires: ['metalFrame'], clickBonus: 0.5 },
  premiumCase: { branch: 'case', slot: [0.5, 4], costs: [4_000_000], requires: ['aluminiumCase', 'clearCover'], clickBonus: 1 },

  mechanicalSwitches: { branch: 'switches', slot: [0.5, 0], costs: [2600], requires: ['moreMoney'], clickBonus: 0.2 },
  lightSwitches: { branch: 'switches', slot: [0, 1], costs: [15_000], requires: ['mechanicalSwitches'], cooldownCut: 0.15 },
  tactileSwitches: { branch: 'switches', slot: [1, 1], costs: [7800], requires: ['mechanicalSwitches'] },
  powerSwitches: { branch: 'switches', slot: [0.5, 2], costs: [40_000], requires: ['lightSwitches', 'tactileSwitches'], clickBonus: 0.5 },
  opticalSwitches: { branch: 'switches', slot: [1, 3], costs: [400_000], requires: ['powerSwitches', 'firstLed'] },
  premiumSwitches: { branch: 'switches', slot: [0.5, 4], costs: [2_000_000], requires: ['powerSwitches', 'opticalSwitches'], clickBonus: 1 },

  fasterReaction: { branch: 'speed', slot: [0.5, 0], costs: [300], requires: [], cooldownCut: 0.1 },
  doubleClick: { branch: 'speed', slot: [0, 1], costs: [9000], requires: ['fasterReaction'] },
  multitouch: { branch: 'speed', slot: [1, 1], costs: [3600], requires: ['fasterReaction', 'secondKey'] },
  turbo: { branch: 'speed', slot: [0, 2], costs: [66_000], requires: ['doubleClick', 'multitouch'], cooldownCut: 0.2 },
  autoPress: { branch: 'speed', slot: [1, 2], costs: [33_000], requires: ['multitouch'] },
  fullAuto: { branch: 'speed', slot: [0.5, 3], costs: [450_000], requires: ['turbo', 'autoPress', 'letterRow'] },

  firstLed: { branch: 'lights', slot: [0.5, 0], costs: [2500], requires: [] },
  rgb: { branch: 'lights', slot: [0.5, 1], costs: [7500], requires: ['firstLed', 'keyGroup'] },
  colorCycle: { branch: 'lights', slot: [0, 2], costs: [31_000], requires: ['rgb'] },
  reactiveLight: { branch: 'lights', slot: [1, 2], costs: [37_000], requires: ['rgb'] },
  lightEffects: { branch: 'lights', slot: [0.5, 3], costs: [210_000], requires: ['colorCycle', 'reactiveLight'], clickBonus: 0.25 },
  rgbSync: { branch: 'lights', slot: [0.5, 4], costs: [1_300_000], requires: ['lightEffects', 'fullLayout'], clickBonus: 0.5 },

  smartKeys: { branch: 'tech', slot: [0.5, 0], costs: [30_000], requires: ['mechanicalSwitches', 'fasterReaction'] },
  macro: { branch: 'tech', slot: [0, 1], costs: [85_000], requires: ['smartKeys', 'multitouch'] },
  combos: { branch: 'tech', slot: [1, 1], costs: [60_000], requires: ['smartKeys', 'keyGroup'] },
  learning: { branch: 'tech', slot: [0.5, 2], costs: [800_000], requires: ['macro', 'combos'] },
  hyperSpeed: { branch: 'tech', slot: [0.5, 3], costs: [1_260_000], requires: ['learning', 'turbo'], cooldownCut: 0.3 },
  ultimate: {
    branch: 'tech',
    slot: [0.5, 4],
    costs: [13_000_000],
    requires: ['hyperSpeed', 'extraKeys', 'wireless', 'premiumCase', 'premiumSwitches', 'fullAuto', 'rgbSync'],
    clickBonus: 2,
  },
} satisfies Record<string, UpgradeData>;

export type UpgradeId = keyof typeof upgradeData;

export interface UpgradeDefinition extends UpgradeData {
  id: UpgradeId;
  requires: readonly UpgradeId[];
}

export const keyboardUpgrades = Object.entries(upgradeData).map(([id, data]) => ({
  id,
  ...data,
})) as unknown as readonly UpgradeDefinition[];

/** Zielwerte der Errungenschaften. */
export const achievementGoals = {
  firstPress: 1,
  saver: 1000,
  diligent: 100,
};
