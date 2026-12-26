import type { Upgrade, UpgradeData } from './upgrade';

/** Balancing-Werte des Zauberwürfels. Zum Ausprobieren hier Zahlen ändern. */
export const cubeConfig = {
  /** So lange klemmt der Würfel nach einer Drehung, in Millisekunden. */
  cooldownMs: 2500,
  /** Geld pro Drehung ohne Upgrades. */
  baseReward: 1,
  /** Zusätzliches Geld pro Drehung je Stufe von „Mehr Geld“. */
  rewardPerLevel: 1,
  /** Felder je Kante am Anfang. */
  size: 3,
  /** Züge zum Verdrehen, je Größe. */
  scrambleTurns: { 3: 3, 4: 3, 5: 4, 7: 5, 20: 8, 100: 18 } as Record<number, number>,
  /** Große Würfel drehen mehrere Ebenen auf einmal: eine je so vieler Felder. */
  fieldsPerTurnedLayer: 7,
  /** Lösen bringt je Zug zum Verdrehen so viele Drehungen Geld. */
  prizePerTurn: 3,
  /** „Doppelte Prämie“ */
  bigPrizeFactor: 2,
  /** „Übung“: Bonus auf die Prämie je gelöstem Würfel. */
  practice: { bonusPerSolve: 0.02, maxBonus: 1 },
  /** „Feuerwerk“ */
  fireworksFactor: 1.5,
  /** „Schwung“: Chance, dass eine Drehung doppelt zählt. */
  swingChance: 0.15,
  /** Pause nach dem Lösen, bevor es weitergeht. */
  solvedPauseMs: 1600,
  /** So lange spielt der Schnelllöser seine Züge, dann folgt die Pause. */
  solverShowMs: 1800,
  /** Abstand der automatischen Drehungen. */
  autoTurnMs: 5000,
  robotArmMs: 2000,
  motorMs: 800,
  /** So oft arbeitet der Schnelllöser. */
  solverMs: 60_000,
  recordSolverMs: 25_000,
  /** Nach so vielen offenen Zügen wird der Würfel neu verdreht. */
  maxOpenTurns: 300,
};

export const cubeBranches = ['size', 'mechanics', 'surface', 'solving', 'automation', 'effects'] as const;
export type CubeBranchId = (typeof cubeBranches)[number];

const upgradeData = {
  moreMoney: { branch: 'trunk', slot: [0, 0], costs: [3, 150, 1300], requires: [] },

  size4: { branch: 'size', slot: [0.5, 0], costs: [300], requires: [], clickBonus: 0.3 },
  size5: { branch: 'size', slot: [0.5, 1], costs: [3500], requires: ['size4', 'oil'], clickBonus: 0.3 },
  size7: { branch: 'size', slot: [0.5, 2], costs: [31_000], requires: ['size5'], clickBonus: 0.4 },
  size20: { branch: 'size', slot: [0.5, 3], costs: [190_000], requires: ['size7', 'bearings'], clickBonus: 0.6 },
  size100: { branch: 'size', slot: [0.5, 4], costs: [1_400_000], requires: ['size20', 'magnets'], clickBonus: 1 },

  oil: { branch: 'mechanics', slot: [0.5, 0], costs: [12], requires: [], cooldownCut: 0.2 },
  springs: { branch: 'mechanics', slot: [0, 1], costs: [400], requires: ['oil'], cooldownCut: 0.2 },
  swing: { branch: 'mechanics', slot: [1, 1], costs: [1200], requires: ['oil'] },
  bearings: { branch: 'mechanics', slot: [0.5, 2], costs: [18_000], requires: ['springs', 'swing'], cooldownCut: 0.25 },
  magnets: { branch: 'mechanics', slot: [0.5, 3], costs: [84_000], requires: ['bearings'], cooldownCut: 0.2, clickBonus: 0.2 },
  floating: { branch: 'mechanics', slot: [0.5, 4], costs: [780_000], requires: ['magnets', 'hologram'], cooldownCut: 0.3 },

  cleaned: { branch: 'surface', slot: [0.5, 0], costs: [24], requires: [], clickBonus: 0.2 },
  newStickers: { branch: 'surface', slot: [0.5, 1], costs: [650], requires: ['cleaned'], clickBonus: 0.2 },
  colorCaps: { branch: 'surface', slot: [0.5, 2], costs: [13_000], requires: ['newStickers'], clickBonus: 0.3 },
  metalBody: { branch: 'surface', slot: [0.5, 3], costs: [54_000], requires: ['colorCaps'], clickBonus: 0.4 },
  gemstones: { branch: 'surface', slot: [0.5, 4], costs: [820_000], requires: ['metalBody', 'glow'], clickBonus: 0.6 },

  hint: { branch: 'solving', slot: [0.5, 0], costs: [34], requires: [] },
  bigPrize: { branch: 'solving', slot: [0, 1], costs: [1800], requires: ['hint'] },
  practice: { branch: 'solving', slot: [1, 1], costs: [5400], requires: ['hint'] },
  solver: { branch: 'solving', slot: [0.5, 2], costs: [38_000], requires: ['bigPrize', 'practice'] },
  recordSolver: { branch: 'solving', slot: [0.5, 3], costs: [350_000], requires: ['solver', 'bearings'] },
  selfSolve: { branch: 'solving', slot: [0.5, 4], costs: [1_300_000], requires: ['recordSolver', 'motor'] },

  autoTurn: { branch: 'automation', slot: [0.5, 0], costs: [860], requires: ['moreMoney', 'oil'] },
  robotArm: { branch: 'automation', slot: [0.5, 1], costs: [20_000], requires: ['autoTurn'] },
  motor: { branch: 'automation', slot: [0.5, 2], costs: [150_000], requires: ['robotArm', 'springs'] },
  ultimate: {
    branch: 'automation',
    slot: [0.5, 4],
    costs: [3_400_000],
    requires: ['motor', 'size100', 'floating', 'gemstones', 'selfSolve', 'fireworks'],
    clickBonus: 2,
  },

  glow: { branch: 'effects', slot: [0.5, 0], costs: [510], requires: ['cleaned'], clickBonus: 0.15 },
  trail: { branch: 'effects', slot: [0.5, 1], costs: [11_000], requires: ['glow'], clickBonus: 0.2 },
  rainbowEdges: { branch: 'effects', slot: [0.5, 2], costs: [41_000], requires: ['trail', 'colorCaps'], clickBonus: 0.3 },
  hologram: { branch: 'effects', slot: [0.5, 3], costs: [360_000], requires: ['rainbowEdges'], clickBonus: 0.4 },
  fireworks: { branch: 'effects', slot: [0.5, 4], costs: [520_000], requires: ['hologram', 'solver'] },
} satisfies Record<string, UpgradeData<CubeBranchId>>;

export type CubeUpgradeId = keyof typeof upgradeData;
export type CubeUpgradeDefinition = Upgrade<CubeUpgradeId, CubeBranchId>;

export const cubeUpgrades = Object.entries(upgradeData).map(([id, data]) => ({
  id,
  ...data,
})) as unknown as readonly CubeUpgradeDefinition[];

/** Felder je Kante, die größte gekaufte Größe gilt. */
export const cubeSizes: readonly [CubeUpgradeId, number][] = [
  ['size100', 100],
  ['size20', 20],
  ['size7', 7],
  ['size5', 5],
  ['size4', 4],
];

/** Zielwerte der Errungenschaften. */
export const cubeAchievementGoals = {
  firstTurn: 1,
  firstSolve: 1,
  solver: 25,
  giant: 100,
};
