import { cubeUpgrades, type CubeUpgradeId } from '../data/cube';
import {
  createCube,
  cubeShop,
  cubeSize,
  hasCubeUpgrade,
  runCubeAutomation,
  solveCube,
  solvingTurn,
  turnAround,
  turnCube,
} from './cube';

/**
 * Wie `simulatePlay`, nur für den Zauberwürfel: dreht, sobald er nicht mehr klemmt, und folgt dem
 * Lösungsweg, wenn es ihn gibt. Nur zum Abstimmen der Preise und für Tests.
 */
export function simulateCube(
  clickEveryMs: number,
  limitSeconds: number,
): { id: CubeUpgradeId; at: number }[] {
  const purchases: { id: CubeUpgradeId; at: number }[] = [];
  const start = 1_000_000;
  let state = createCube(7);
  let target: CubeUpgradeId | undefined;
  for (let now = start; now < start + limitSeconds * 1000; now += clickEveryMs) {
    state = runCubeAutomation(state, now).state;
    state = solveCube(state, now).state;
    const hinted = hasCubeUpgrade(state, 'hint') ? solvingTurn(state) : undefined;
    state = turnCube(state, hinted ?? turnAround(cubeSize(state), 1, 0, 1), now).state;
    target ??= cubeUpgrades
      .filter(({ id }) => ['available', 'tooExpensive'].includes(cubeShop.upgradeStatus(state, id)))
      .map(({ id }) => ({ id, cost: cubeShop.nextCost(state, id) ?? Infinity }))
      .sort((a, b) => a.cost - b.cost)[0]?.id;
    if (!target) {
      break;
    }
    if (cubeShop.upgradeStatus(state, target) === 'available') {
      state = cubeShop.buyUpgrade(state, target);
      purchases.push({ id: target, at: (now - start) / 1000 });
      target = undefined;
    }
  }
  return purchases;
}
