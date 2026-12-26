import {
  cubeShop,
  rescramble,
  rewardPerTurn,
  solveCube,
  solvePrize,
  solverPauseMs,
  solverReady,
  turnCooldownMs,
  turnCube,
  turnRandomly,
  type CubeResult,
} from '../logic/cube';
import type { App, Screen } from './app';
import { createCubeBoard } from './cubeBoard';
import { button, el } from './dom';
import { gameHeader } from './gameHeader';
import { celebrationMs } from './pixelEffects';

/** So viele Drehungen lang steht da, wie man dreht. */
const hintTurns = 3;

export function cubeScreen(app: App): Screen {
  const { texts } = app;
  const { unlimitedMoney } = app.settings;
  const header = gameHeader(app, texts.cube, () => app.show('menu'), () => app.cube.money);
  const board = createCubeBoard(app, {
    onTurn: (turn) => play(turnCube(app.cube, turn, app.now())),
    onTap: () => play(turnRandomly(app.cube, app.now())),
  });
  const hint = el('p', { className: 'hint', role: 'status' }, texts.turnHint);
  const banner = el('p', { className: 'celebration', role: 'status' }, texts.cubeCelebration);
  const solve = button(texts.solveNow, 'button', () => play(solveCube(app.cube, app.now())), 'solver');
  const solveLabel = solve.querySelector('span');
  const tools = el(
    'div',
    { className: 'cube-tools' },
    button(texts.lookAround, 'button', () => board.lookAround(), 'colorCycle'),
    button(texts.scramble, 'button', () => play(rescramble(app.cube, app.now())), 'shuffle'),
    solve,
  );
  const facts = el('p', { className: 'facts' });
  const prize = el('p', { className: 'combo' });
  const badge = el('span', { className: 'badge' });
  const openTree = button(texts.skillTree, 'button accent', () => app.show('cubetree'), 'tree');
  openTree.append(badge);

  const stage = el(
    'section',
    { className: 'stage cube-stage', ariaLabel: texts.cube },
    board.root,
    hint,
    tools,
    banner,
  );

  function play({ state, events }: CubeResult): void {
    if (events.length > 0) {
      app.setCube(state);
      board.show(events);
      update();
    }
  }

  function setText(element: Element | null | undefined, text: string): void {
    if (element && element.textContent !== text) {
      element.textContent = text;
    }
  }

  facts.append(...Array.from({ length: 3 }, () => el('span')));
  prize.append(`${texts.solvePrize}:`, el('strong'));

  function update(): void {
    const { cube } = app;
    const now = app.now();
    header.update();
    setText(facts.children[0], texts.perTurn(app.formatMoney(rewardPerTurn(cube))));
    setText(facts.children[1], texts.cooldown(app.formatNumber(turnCooldownMs(cube) / 1000, 1)));
    setText(facts.children[2], texts.solvedTimes(app.formatNumber(cube.solves)));
    setText(prize.lastElementChild, `+${app.formatMoney(solvePrize(cube))}`);

    solve.hidden = solverPauseMs(cube) === undefined;
    const wait = Math.ceil((cube.solverReadyAt - now) / 1000);
    setText(solveLabel, wait > 0 ? texts.solveWait(app.formatNumber(wait)) : texts.solveNow);
    solve.setAttribute('aria-disabled', String(!solverReady(cube, now)));

    hint.hidden = cube.turns >= hintTurns;
    stage.classList.toggle('with-hint', !hint.hidden);
    const available = cubeShop.availableUpgrades(cube, unlimitedMoney);
    setText(badge, String(available));
    badge.hidden = available === 0;
    badge.setAttribute('aria-label', texts.availableUpgrades(available));
    banner.classList.toggle('visible', now - app.celebrationAt < celebrationMs);
  }

  update();
  const timer = window.setInterval(update, 100);
  const root = el(
    'div',
    { className: 'game' },
    header.root,
    stage,
    el('footer', {}, facts, prize, openTree),
  );

  return {
    root,
    onOpen: () => board.focus(),
    onCubeAutomation: (events) => {
      board.show(events);
      update();
    },
    dispose: () => {
      clearInterval(timer);
      board.dispose();
    },
  };
}
