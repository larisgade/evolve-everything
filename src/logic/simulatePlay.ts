import { keyboardUpgrades, type UpgradeId } from '../data/keyboard';
import {
  buyUpgrade,
  cooldownLeft,
  createKeyboard,
  nextCost,
  ownedKeys,
  plugIn,
  pressKey,
  runAutomation,
  upgradeStatus,
} from './keyboard';

export interface Purchase {
  id: UpgradeId;
  /** Spielzeit beim Kauf in Sekunden. */
  at: number;
}

/**
 * Spielt mit einem Modellspieler: klickt einmal je `clickEveryMs` auf eine bereite Taste und spart
 * immer auf das günstigste freigeschaltete Upgrade. Nur zum Abstimmen der Preise und für Tests.
 */
export function simulatePlay(clickEveryMs: number, limitSeconds: number): Purchase[] {
  const purchases: Purchase[] = [];
  let state = plugIn(createKeyboard(7));
  let target: UpgradeId | undefined;
  for (let now = 1_000_000; now < 1_000_000 + limitSeconds * 1000; now += clickEveryMs) {
    state = runAutomation(state, now).state;
    const key = ownedKeys(state).find(({ id }) => cooldownLeft(state, id, now) === 0);
    if (key) {
      state = pressKey(state, key.id, now).state;
    }
    target ??= keyboardUpgrades
      .filter(({ id }) => ['available', 'tooExpensive'].includes(upgradeStatus(state, id)))
      .map(({ id }) => ({ id, cost: nextCost(state, id) ?? Infinity }))
      .sort((a, b) => a.cost - b.cost)[0]?.id;
    if (!target) {
      break;
    }
    if (upgradeStatus(state, target) === 'available') {
      state = buyUpgrade(state, target);
      purchases.push({ id: target, at: (now - 1_000_000) / 1000 });
      target = undefined;
    }
  }
  return purchases;
}
