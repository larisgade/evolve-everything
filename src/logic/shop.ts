import type { Upgrade } from '../data/upgrade';

/** Der Teil eines Spielstands, den jedes Objekt mit Skilltree hat. */
export interface Wallet<Id extends string> {
  /** Geld ist immer auf eine Nachkommastelle gerundet, siehe `roundMoney`. */
  money: number;
  /** Gekaufte Stufe je Upgrade. Fehlt ein Eintrag, ist die Stufe 0. */
  upgrades: Partial<Record<Id, number>>;
}

export type UpgradeStatus = 'locked' | 'tooExpensive' | 'available' | 'maxed';

/** Rundet auf Zehntel, damit auch +20 % auf 1 Geld etwas bringen und sich keine Rechenfehler sammeln. */
export function roundMoney(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Kaufregeln für den Skilltree eines Objekts. */
export function createShop<Id extends string>(upgrades: readonly Upgrade<Id>[]) {
  type State = Wallet<Id>;
  const byId = new Map(upgrades.map((upgrade) => [upgrade.id, upgrade]));

  function findUpgrade(id: Id): Upgrade<Id> {
    const upgrade = byId.get(id);
    if (!upgrade) {
      throw new Error(`Unbekanntes Upgrade: ${id}`);
    }
    return upgrade;
  }

  function upgradeLevel(state: State, id: Id): number {
    return state.upgrades[id] ?? 0;
  }

  function hasUpgrade(state: State, id: Id): boolean {
    return upgradeLevel(state, id) > 0;
  }

  /** Preis der nächsten Stufe, oder `undefined`, wenn es keine gibt. */
  function nextCost(state: State, id: Id): number | undefined {
    return findUpgrade(id).costs[upgradeLevel(state, id)];
  }

  /** Mit `unlimitedMoney` (Testschalter) ist nie etwas zu teuer. */
  function upgradeStatus(state: State, id: Id, unlimitedMoney = false): UpgradeStatus {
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
  function buyUpgrade<S extends State>(state: S, id: Id, unlimitedMoney = false): S {
    const cost = nextCost(state, id);
    if (cost === undefined || upgradeStatus(state, id, unlimitedMoney) !== 'available') {
      return state;
    }
    return {
      ...state,
      money: unlimitedMoney ? state.money : roundMoney(state.money - cost),
      upgrades: { ...state.upgrades, [id]: upgradeLevel(state, id) + 1 },
    };
  }

  /** Zahl der Upgrades, die gerade gekauft werden können. */
  function availableUpgrades(state: State, unlimitedMoney = false): number {
    return upgrades.filter(({ id }) => upgradeStatus(state, id, unlimitedMoney) === 'available').length;
  }

  /** Gekaufte und insgesamt kaufbare Upgrade-Stufen. */
  function upgradeProgress(state: State): { bought: number; total: number } {
    return {
      bought: upgrades.reduce((sum, { id }) => sum + upgradeLevel(state, id), 0),
      total: upgrades.reduce((sum, { costs }) => sum + costs.length, 0),
    };
  }

  const owned = (state: State): Upgrade<Id>[] => upgrades.filter(({ id }) => hasUpgrade(state, id));

  /** Alle Boni auf das Geld pro Klick, miteinander multipliziert. */
  function clickFactor(state: State): number {
    return owned(state).reduce((factor, { clickBonus = 0 }) => factor * (1 + clickBonus), 1);
  }

  /** Verbleibender Anteil der Abklingzeit. */
  function cooldownFactor(state: State): number {
    return owned(state).reduce((factor, { cooldownCut = 0 }) => factor * (1 - cooldownCut), 1);
  }

  /** Liest gespeicherte Stufen und verwirft Unbekanntes. */
  function readLevels(saved: Record<string, unknown>): Partial<Record<Id, number>> {
    const levels: Partial<Record<Id, number>> = {};
    for (const { id, costs } of upgrades) {
      const level = saved[id];
      if (typeof level === 'number' && Number.isSafeInteger(level) && level > 0) {
        levels[id] = Math.min(level, costs.length);
      }
    }
    return levels;
  }

  return {
    findUpgrade,
    upgradeLevel,
    hasUpgrade,
    nextCost,
    upgradeStatus,
    buyUpgrade,
    availableUpgrades,
    upgradeProgress,
    clickFactor,
    cooldownFactor,
    readLevels,
  };
}
