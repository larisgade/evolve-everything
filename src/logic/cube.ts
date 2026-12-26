import {
  cubeAchievementGoals,
  cubeConfig,
  cubeSizes,
  cubeUpgrades,
  type CubeUpgradeId,
} from '../data/cube';
import {
  inverseTurn,
  isSolved,
  solvedStickers,
  turnStickers,
  type Axis,
  type Stickers,
  type Turn,
} from './cubeStickers';
import { createRandom } from './random';
import { createShop, roundMoney, type Wallet } from './shop';

export interface CubeState extends Wallet<CubeUpgradeId> {
  totalEarned: number;
  /** Drehungen des Spielers, ohne Automatik. */
  turns: number;
  /** So oft wurde der Würfel gelöst. */
  solves: number;
  /** Alle Züge seit dem gelösten Würfel. Rückwärts gespielt lösen sie ihn. */
  openTurns: Turn[];
  /** Ergibt sich aus Größe und `openTurns` und wird deshalb nicht gespeichert. */
  stickers: Stickers;
  /** Zeitpunkte in Millisekunden seit 1970. */
  turnedAt: number;
  readyAt: number;
  solverReadyAt: number;
  /** Bis dahin wird ein gelöster Würfel gezeigt und neu verdreht. Wird nicht gespeichert. */
  pausedUntil: number;
  /** Startwert für den nächsten Zufall, damit alles nachrechenbar bleibt. */
  seed: number;
  /** Nächste automatische Drehung. Wird nicht gespeichert. */
  autoAt?: number;
}

/** Was die Oberfläche der Reihe nach zeigen soll. */
export type CubeEvent =
  | { kind: 'turn'; at: number; turn: Turn; reward: number; auto: boolean; special: boolean }
  /** Der Schnelllöser spielt alle Züge am Stück. */
  | { kind: 'solver'; at: number; turns: Turn[] }
  | { kind: 'solved'; at: number; reward: number }
  | { kind: 'scramble'; at: number; turns: Turn[] };

export interface CubeResult {
  state: CubeState;
  events: CubeEvent[];
}

const shop = createShop<CubeUpgradeId>(cubeUpgrades);
const { hasUpgrade, upgradeLevel, upgradeProgress } = shop;
export const hasCubeUpgrade = hasUpgrade;
export const cubeShop = { ...shop, buyUpgrade: buyCubeUpgrade };

export function createCube(seed = 1): CubeState {
  return scramble({
    money: 0,
    totalEarned: 0,
    turns: 0,
    solves: 0,
    upgrades: {},
    openTurns: [],
    stickers: solvedStickers(cubeConfig.size),
    turnedAt: 0,
    readyAt: 0,
    solverReadyAt: 0,
    pausedUntil: 0,
    seed,
  });
}

/** Felder je Kante. */
export function cubeSize(state: Pick<CubeState, 'upgrades'>): number {
  return cubeSizes.find(([id]) => (state.upgrades[id] ?? 0) > 0)?.[1] ?? cubeConfig.size;
}

/** Geld pro Drehung ohne Zufall. */
export function rewardPerTurn(state: CubeState): number {
  const base = cubeConfig.baseReward + upgradeLevel(state, 'moreMoney') * cubeConfig.rewardPerLevel;
  return roundMoney(base * shop.clickFactor(state));
}

/** Geld für einen gelösten Würfel. */
export function solvePrize(state: CubeState): number {
  const { prizePerTurn, bigPrizeFactor, practice, fireworksFactor } = cubeConfig;
  let factor = prizePerTurn * scrambleLength(cubeSize(state));
  if (hasUpgrade(state, 'bigPrize')) {
    factor *= bigPrizeFactor;
  }
  if (hasUpgrade(state, 'practice')) {
    factor *= 1 + Math.min(practice.maxBonus, state.solves * practice.bonusPerSolve);
  }
  if (hasUpgrade(state, 'fireworks')) {
    factor *= fireworksFactor;
  }
  return roundMoney(rewardPerTurn(state) * factor);
}

export function turnCooldownMs(state: CubeState): number {
  return Math.round(cubeConfig.cooldownMs * shop.cooldownFactor(state));
}

export function turnCooldownLeft(state: CubeState, now: number): number {
  return Math.max(0, state.readyAt - now);
}

/** Pause des Schnelllösers, `undefined` ohne das Upgrade. */
export function solverPauseMs(state: CubeState): number | undefined {
  if (hasUpgrade(state, 'recordSolver')) {
    return cubeConfig.recordSolverMs;
  }
  return hasUpgrade(state, 'solver') ? cubeConfig.solverMs : undefined;
}

/** Abstand der automatischen Drehungen, `undefined` ohne Automatik. */
export function autoTurnMs(state: CubeState): number | undefined {
  if (hasUpgrade(state, 'motor')) return cubeConfig.motorMs;
  if (hasUpgrade(state, 'robotArm')) return cubeConfig.robotArmMs;
  return hasUpgrade(state, 'autoTurn') ? cubeConfig.autoTurnMs : undefined;
}

/** So viele Ebenen dreht ein Zug auf einmal. */
export function turnedLayers(size: number): number {
  return Math.max(1, Math.round(size / cubeConfig.fieldsPerTurnedLayer));
}

/** Zug rund um die angefasste Ebene. */
export function turnAround(size: number, axis: Axis, layer: number, quarters: Turn['quarters']): Turn {
  const layers = turnedLayers(size);
  const from = Math.min(size - layers, Math.max(0, layer - Math.floor(layers / 2)));
  return { axis, from, to: from + layers - 1, quarters };
}

/** Der nächste Zug zum gelösten Würfel. */
export function solvingTurn({ openTurns }: CubeState): Turn | undefined {
  const last = openTurns.at(-1);
  return last && inverseTurn(last);
}

function scrambleLength(size: number): number {
  return cubeConfig.scrambleTurns[size] ?? 3;
}

/** Hängt einen Zug an. Zwei Züge derselben Ebenen werden zu einem, eine volle Drehung fällt weg. */
function addTurn(turns: readonly Turn[], turn: Turn): Turn[] {
  const last = turns.at(-1);
  if (last?.axis !== turn.axis || last.from !== turn.from || last.to !== turn.to) {
    return [...turns, turn];
  }
  const quarters = (last.quarters + turn.quarters) % 4;
  const rest = turns.slice(0, -1);
  return quarters === 0 ? rest : [...rest, { ...turn, quarters: quarters as Turn['quarters'] }];
}

/** Spielt Züge auf einen gelösten Würfel. */
export function stickersAfter(size: number, turns: readonly Turn[]): Stickers {
  return turns.reduce((stickers, turn) => turnStickers(stickers, size, turn), solvedStickers(size));
}

/** Verdreht einen neuen, gelösten Würfel. */
function scramble(state: CubeState): CubeState {
  const size = cubeSize(state);
  const random = createRandom(state.seed);
  const pick = (count: number): number => Math.floor(random() * count);
  const turns: Turn[] = [];
  while (turns.length < scrambleLength(size)) {
    // Nie zweimal hintereinander dieselbe Achse, sonst könnten sich Züge aufheben.
    const axis = (((turns.at(-1)?.axis ?? pick(3)) + 1 + pick(2)) % 3) as Axis;
    turns.push(turnAround(size, axis, pick(size), pick(2) === 0 ? 1 : 3));
  }
  const stickers = stickersAfter(size, turns);
  const next = { ...state, seed: state.seed + 1, openTurns: turns, stickers };
  return isSolved(stickers, size) ? scramble(next) : next;
}

/** Schreibt die Prämie gut und verdreht den Würfel neu. */
function finishSolve({ state, events }: CubeResult, now: number): CubeResult {
  const reward = solvePrize(state);
  const pausedUntil =
    now + cubeConfig.solvedPauseMs + (events[0]?.kind === 'solver' ? cubeConfig.solverShowMs : 0);
  const next = scramble({
    ...state,
    money: roundMoney(state.money + reward),
    totalEarned: roundMoney(state.totalEarned + reward),
    solves: state.solves + 1,
    pausedUntil,
    readyAt: Math.max(state.readyAt, pausedUntil),
  });
  return {
    state: next,
    events: [
      ...events,
      { kind: 'solved', at: now, reward },
      { kind: 'scramble', at: now, turns: next.openTurns },
    ],
  };
}

function applyTurn(state: CubeState, turn: Turn, now: number, auto: boolean, factor: number): CubeResult {
  const size = cubeSize(state);
  const reward = roundMoney(rewardPerTurn(state) * factor);
  const stickers = turnStickers(state.stickers, size, turn);
  const next: CubeState = {
    ...state,
    money: roundMoney(state.money + reward),
    totalEarned: roundMoney(state.totalEarned + reward),
    openTurns: addTurn(state.openTurns, turn),
    stickers,
  };
  const result: CubeResult = {
    state: next,
    events: [{ kind: 'turn', at: now, turn, reward, auto, special: factor > 1 }],
  };
  if (isSolved(stickers, size)) {
    return finishSolve(result, now);
  }
  if (next.openTurns.length > cubeConfig.maxOpenTurns) {
    const mixed = scramble(next);
    return { state: mixed, events: [...result.events, { kind: 'scramble', at: now, turns: mixed.openTurns }] };
  }
  return result;
}

/** Drehung des Spielers. Klemmt der Würfel noch, passiert nichts. */
export function turnCube(state: CubeState, turn: Turn, now: number): CubeResult {
  const size = cubeSize(state);
  if (turnCooldownLeft(state, now) > 0 || turn.from < 0 || turn.from > turn.to || turn.to >= size) {
    return { state, events: [] };
  }
  let { seed } = state;
  let factor = 1;
  if (hasUpgrade(state, 'swing')) {
    factor = createRandom(seed)() < cubeConfig.swingChance ? 2 : 1;
    seed += 1;
  }
  const ready = { ...state, seed, turns: state.turns + 1, turnedAt: now, readyAt: now + turnCooldownMs(state) };
  return applyTurn(ready, turn, now, false, factor);
}

/** Drehung an einer zufälligen Stelle. Den letzten Zug macht sie nie gleich wieder rückgängig. */
export function turnRandomly(state: CubeState, now: number): CubeResult {
  const size = cubeSize(state);
  const random = createRandom(state.seed);
  const pick = (count: number): number => Math.floor(random() * count);
  const undo = solvingTurn(state);
  let turn: Turn;
  do {
    turn = turnAround(size, pick(3) as Axis, pick(size), pick(2) === 0 ? 1 : 3);
  } while (undo?.axis === turn.axis && undo.from === turn.from);
  const result = turnCube({ ...state, seed: state.seed + 1 }, turn, now);
  return result.events.length > 0 ? result : { state, events: [] };
}

/** Mischt neu, ohne Geld. Für alle, die sich verdreht haben. */
export function rescramble(state: CubeState, now: number): CubeResult {
  const next = scramble(state);
  return { state: next, events: [{ kind: 'scramble', at: now, turns: next.openTurns }] };
}

export function solverReady(state: CubeState, now: number): boolean {
  return solverPauseMs(state) !== undefined && now >= state.solverReadyAt && now >= state.readyAt;
}

/** Schnelllöser: löst den ganzen Würfel auf einmal. */
export function solveCube(state: CubeState, now: number): CubeResult {
  if (!solverReady(state, now)) {
    return { state, events: [] };
  }
  const turns = [...state.openTurns].reverse().map(inverseTurn);
  const solved = { ...state, solverReadyAt: now + (solverPauseMs(state) ?? 0) };
  return finishSolve({ state: solved, events: [{ kind: 'solver', at: now, turns }] }, now);
}

/** Länger als das holt die Automatik nichts nach, etwa wenn der Computer geschlafen hat. */
const catchUpMs = 20_000;

/** Holt alle automatischen Drehungen nach. Sie führen immer den nächsten Zug zur Lösung aus. */
export function runCubeAutomation(state: CubeState, now: number): CubeResult {
  let result: CubeResult = { state, events: [] };
  const add = (next: CubeResult): void => {
    result = { state: next.state, events: [...result.events, ...next.events] };
  };
  if (hasUpgrade(state, 'selfSolve') && solverReady(state, now)) {
    add(solveCube(state, now));
  }
  const interval = autoTurnMs(state);
  if (interval === undefined) {
    return result;
  }
  let due = Math.max(state.autoAt ?? now + interval, now - catchUpMs);
  while (due <= now) {
    const { state: current } = result;
    const turn = solvingTurn(current);
    if (due >= current.pausedUntil && turn) {
      add(applyTurn(current, turn, due, true, 1));
    }
    due += interval;
  }
  return due === state.autoAt ? result : { ...result, state: { ...result.state, autoAt: due } };
}

/** Kauft wie im Laden üblich. Ein größerer Würfel kommt frisch verdreht. */
function buyCubeUpgrade(state: CubeState, id: CubeUpgradeId, unlimitedMoney = false): CubeState {
  const bought = shop.buyUpgrade(state, id, unlimitedMoney);
  return cubeSize(bought) === cubeSize(state) ? bought : scramble(bought);
}

export type CubeAchievementId = keyof typeof cubeAchievementGoals | 'allCubeUpgrades';

export function cubeAchievements(
  state: CubeState,
): { id: CubeAchievementId; current: number; goal: number; done: boolean }[] {
  const { bought, total } = upgradeProgress(state);
  const entries: [CubeAchievementId, number, number][] = [
    ['firstTurn', state.turns, cubeAchievementGoals.firstTurn],
    ['firstSolve', state.solves, cubeAchievementGoals.firstSolve],
    ['solver', state.solves, cubeAchievementGoals.solver],
    ['giant', cubeSize(state), cubeAchievementGoals.giant],
    ['allCubeUpgrades', bought, total],
  ];
  return entries.map(([id, value, goal]) => ({
    id,
    current: Math.min(value, goal),
    goal,
    done: value >= goal,
  }));
}
