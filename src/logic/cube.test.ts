import { describe, expect, it } from 'vitest';
import { cubeConfig, cubeUpgrades, type CubeUpgradeId } from '../data/cube';
import {
  createCube,
  cubeAchievements,
  cubeShop,
  cubeSize,
  rescramble,
  rewardPerTurn,
  runCubeAutomation,
  solveCube,
  solvePrize,
  solvingTurn,
  stickersAfter,
  turnAround,
  turnCooldownMs,
  turnCube,
  turnRandomly,
  type CubeState,
} from './cube';
import { isSolved } from './cubeStickers';
import { simulateCube } from './simulateCube';

const now = 1_000_000;
const rich = (state: CubeState): CubeState => ({ ...state, money: 1e12 });
/** Kauft die Upgrades mitsamt allem, was sie voraussetzen. */
function withUpgrades(...ids: CubeUpgradeId[]): CubeState {
  const buy = (state: CubeState, id: CubeUpgradeId): CubeState =>
    cubeShop.hasUpgrade(state, id)
      ? state
      : cubeShop.buyUpgrade(rich(cubeShop.findUpgrade(id).requires.reduce(buy, state)), id);
  return { ...ids.reduce(buy, createCube(5)), money: 0 };
}
const solvedAlready = (state: CubeState) => isSolved(state.stickers, cubeSize(state));

describe('Drehen', () => {
  it('bringt Geld und klemmt danach', () => {
    const start = createCube();
    const turn = turnAround(3, 1, 2, 1);
    const { state, events } = turnCube(start, turn, now);
    expect(state).toMatchObject({ money: 1, totalEarned: 1, turns: 1, readyAt: now + cubeConfig.cooldownMs });
    expect(events).toMatchObject([{ kind: 'turn', turn, reward: 1, auto: false }]);
    expect(turnCube(state, turn, now + cubeConfig.cooldownMs - 1)).toEqual({ state, events: [] });
    expect(turnCube(state, turn, now + cubeConfig.cooldownMs).state.money).toBe(2);
  });

  it('lehnt Ebenen ab, die es nicht gibt', () => {
    const start = createCube();
    expect(turnCube(start, { axis: 0, from: 2, to: 3, quarters: 1 }, now).state).toBe(start);
  });

  it('beginnt verdreht, und die offenen Züge passen immer zu den Aufklebern', () => {
    let state = createCube();
    expect(solvedAlready(state)).toBe(false);
    for (let index = 0; index < 60; index += 1) {
      const turn = turnAround(3, (index % 3) as 0 | 1 | 2, (index * 7) % 3, index % 2 ? 1 : 2);
      state = turnCube(state, turn, now + index * 10_000).state;
      expect(state.stickers).toEqual(stickersAfter(3, state.openTurns));
    }
  });

  it('dreht bei einem Klick an wechselnden Stellen und nie gleich wieder zurück', () => {
    let state = createCube();
    const places = new Set<string>();
    for (let index = 0; index < 80; index += 1) {
      const undo = solvingTurn(state);
      const result = turnRandomly(state, now + index * 10_000);
      const [event] = result.events;
      if (event?.kind !== 'turn') throw new Error('keine Drehung');
      expect(event.turn).not.toEqual(undo);
      places.add(`${event.turn.axis}/${event.turn.from}`);
      state = result.state;
    }
    expect(places.size).toBe(9);
    expect(state.turns).toBe(80);
    expect(turnRandomly(state, state.readyAt - 1)).toEqual({ state, events: [] });
  });

  it('fasst Drehungen derselben Ebene zusammen', () => {
    const start = createCube();
    const turn = turnAround(3, 1, 1, 1);
    let state = start;
    for (let index = 0; index < 4; index += 1) state = turnCube(state, turn, now + index * 10_000).state;
    expect(state.stickers).toEqual(start.stickers);
    expect(state.openTurns.length).toBeLessThanOrEqual(start.openTurns.length + 1);
  });
});

describe('Lösen', () => {
  it('zahlt die Prämie, wenn man den Zügen zurück folgt, und verdreht neu', () => {
    let state = createCube();
    const prize = solvePrize(state);
    const steps = state.openTurns.length;
    let last;
    for (let index = 0; index < steps; index += 1) {
      const turn = solvingTurn(state);
      if (!turn) throw new Error('kein Zug');
      last = turnCube(state, turn, now + index * 10_000);
      state = last.state;
    }
    expect(last?.events.map(({ kind }) => kind)).toEqual(['turn', 'solved', 'scramble']);
    expect(state).toMatchObject({ solves: 1, money: steps + prize });
    expect(solvedAlready(state)).toBe(false);
    expect(cubeAchievements(state).filter(({ done }) => done).map(({ id }) => id)).toEqual(['firstTurn', 'firstSolve']);
  });

  it('zahlt fürs neue Mischen nichts', () => {
    const start = createCube();
    const { state } = rescramble(start, now);
    expect(state.money).toBe(0);
    expect(state.stickers).not.toEqual(start.stickers);
  });

  it('geht mit dem Schnelllöser auf einmal, aber nur nach der Pause', () => {
    expect(solveCube(createCube(), now).events).toEqual([]);
    const start = withUpgrades('solver');
    const { state, events } = solveCube(start, now);
    expect(events.map(({ kind }) => kind)).toEqual(['solver', 'solved', 'scramble']);
    expect(state.money).toBe(solvePrize(start));
    const [solver] = events;
    const turns = solver?.kind === 'solver' ? solver.turns : [];
    expect(isSolved(stickersAfter(cubeSize(start), [...start.openTurns, ...turns]), cubeSize(start))).toBe(true);
    expect(solveCube(state, now + cubeConfig.solverMs - 1).events).toEqual([]);
    expect(solveCube(state, now + cubeConfig.solverMs).events).toHaveLength(3);
  });
});

describe('Automatik', () => {
  it('dreht zur Lösung hin und löst irgendwann', () => {
    let state = runCubeAutomation(withUpgrades('autoTurn'), now).state;
    const open = state.openTurns.length;
    const first = runCubeAutomation(state, now + cubeConfig.autoTurnMs);
    expect(first.events).toMatchObject([{ kind: 'turn', auto: true }]);
    expect(first.state.openTurns).toHaveLength(open - 1);
    expect(first.state.turns).toBe(0);
    state = first.state;
    for (let step = 2; step <= open; step += 1) state = runCubeAutomation(state, now + step * cubeConfig.autoTurnMs).state;
    expect(state.solves).toBe(1);
  });

  it('holt nach einer langen Pause nur wenig nach', () => {
    const { state } = runCubeAutomation(withUpgrades('motor'), now);
    expect(runCubeAutomation(state, now + 8 * 3_600_000).events.length).toBeLessThan(60);
  });

  it('löst mit „Löst sich selbst“ ohne Klick', () => {
    expect(runCubeAutomation(withUpgrades('selfSolve'), now).events[0]?.kind).toBe('solver');
  });
});

describe('Skilltree des Würfels', () => {
  it('kennt alle Voraussetzungen und legt keine zwei Upgrades auf denselben Platz', () => {
    const known = new Set(cubeUpgrades.map(({ id }) => id));
    for (const { id, requires } of cubeUpgrades) {
      expect(requires.every((required) => known.has(required)), id).toBe(true);
    }
    expect(new Set(cubeUpgrades.map(({ branch, slot }) => `${branch}/${slot.join()}`)).size).toBe(cubeUpgrades.length);
  });

  it('macht jedes Upgrade spürbar', () => {
    for (const { id } of cubeUpgrades) {
      const { [id]: _, ...rest } = withUpgrades(id).upgrades;
      const after = withUpgrades(id);
      const before = { ...after, upgrades: rest };
      const effect = (state: CubeState) => [rewardPerTurn(state), turnCooldownMs(state), cubeSize(state), solvePrize(state)].join();
      // Diese wirken anders: Hinweis, Zufall, Übung und alles, was von selbst läuft.
      const other = ['hint', 'swing', 'practice', 'solver', 'recordSolver', 'selfSolve', 'autoTurn', 'robotArm', 'motor'];
      expect(effect(before) !== effect(after) || other.includes(id), id).toBe(true);
    }
  });

  it('wächst auf bis zu 100 Felder je Kante und bleibt lösbar', () => {
    const state = withUpgrades('size100');
    expect(cubeSize(state)).toBe(100);
    expect(solvedAlready(state)).toBe(false);
    expect(isSolved(stickersAfter(100, [...state.openTurns, ...solveTurns(state)]), 100)).toBe(true);
  });

  it('dauert mit einem Klick pro Sekunde ungefähr eine gute Stunde', () => {
    const purchases = simulateCube(1000, 3 * 3600);
    expect(purchases[4]?.at).toBeLessThan(150);
    const end = purchases.at(-1);
    expect(end?.id).toBe('ultimate');
    expect(end?.at).toBeGreaterThan(3600);
    expect(end?.at).toBeLessThan(1.5 * 3600);
  });
});

function solveTurns(state: CubeState) {
  const [solver] = solveCube({ ...state, upgrades: { ...state.upgrades, solver: 1 } }, now).events;
  return solver?.kind === 'solver' ? solver.turns : [];
}
