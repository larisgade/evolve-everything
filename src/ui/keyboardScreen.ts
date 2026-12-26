import { keyboardConfig, type UpgradeId } from '../data/keyboard';
import {
  achievements,
  buyUpgrade,
  cooldownLeft,
  keyCount,
  pressKey,
  rewardPerPress,
  type KeyboardState,
} from '../logic/keyboard';
import type { App, Screen } from './app';
import { button, el } from './dom';
import { backButton } from './menuScreens';
import { pixelImage } from './pixelArt';
import { drawKey, keyImageHeight, keyImageWidth } from './pixelKey';
import { createSkillTree } from './skillTree';

const keyLetters = ['E', 'V'];
const toastMs = 3500;

interface KeyView {
  root: HTMLButtonElement;
  context: CanvasRenderingContext2D;
  status: HTMLElement;
  reward: number;
}

export function keyboardScreen(app: App): Screen {
  const { texts } = app;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const keys: KeyView[] = [];

  const money = el('strong', {});
  const moneyLabel = el('span', { className: 'visually-hidden' }, `${texts.money}: `);
  const perPress = el('p', { className: 'per-press' });
  const keyRow = el('div', { className: 'keys' });
  const toast = el('div', { className: 'toast', role: 'status' });
  const achievementList = el('ul', { className: 'achievements' });
  const dialog = el(
    'dialog',
    {},
    el('h2', {}, texts.achievements),
    achievementList,
    button(texts.close, 'action', () => dialog.close()),
  );
  dialog.setAttribute('aria-label', texts.achievements);
  const tree = createSkillTree(app, buy);

  const root = el(
    'div',
    { className: 'game' },
    el(
      'header',
      {},
      backButton(app),
      el('p', { className: 'money' }, pixelImage('coin'), moneyLabel, money),
      button(texts.achievements, 'quiet', () => dialog.showModal()),
    ),
    el('section', { className: 'stage', ariaLabel: texts.keyboard }, keyRow, perPress),
    el('section', { className: 'skills' }, el('h2', {}, texts.skillTree), tree.root),
    toast,
    dialog,
  );

  let toastTimer = 0;
  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), toastMs);
  }

  function apply(next: KeyboardState): void {
    const before = achievements(app.keyboard);
    app.setKeyboard(next);
    const reached = achievements(next).filter(({ done }, index) => done && !before[index]?.done);
    if (reached.length > 0) {
      const names = reached.map(({ id }) => texts.achievementNames[id].name).join(', ');
      showToast(`${texts.achievementDone}: ${names}`);
    }
    update();
  }

  function press(index: number): void {
    const next = pressKey(app.keyboard, index, app.now());
    const view = keys[index];
    if (next === app.keyboard || !view) {
      return;
    }
    view.reward = next.money - app.keyboard.money;
    apply(next);
  }

  function buy(id: UpgradeId): void {
    const next = buyUpgrade(app.keyboard, id);
    if (next !== app.keyboard) {
      apply(next);
    }
  }

  function addKey(index: number): void {
    const canvas = el('canvas', { width: keyImageWidth, height: keyImageHeight });
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas wird nicht unterstützt');
    }
    const status = el('span', { className: 'key-status' });
    const keyRoot = el('button', { type: 'button', className: 'key' }, canvas, status);
    keyRoot.setAttribute('aria-label', texts.key(index + 1));
    keyRoot.addEventListener('click', () => press(index));
    keyRow.append(keyRoot);
    keys.push({ root: keyRoot, context, status, reward: rewardPerPress(app.keyboard) });
  }

  /** Bringt alles auf Stand, was sich nur durch Klicks und Käufe ändert. */
  function update(): void {
    const state = app.keyboard;
    while (keys.length < keyCount(state)) {
      addKey(keys.length);
    }
    keyRow.dataset.count = String(keys.length);
    money.textContent = app.formatNumber(state.money);
    perPress.textContent = texts.perPress(app.formatNumber(rewardPerPress(state)));
    tree.update(state);
    achievementList.replaceChildren(
      ...achievements(state).map(({ id, current, goal, done }) => {
        const { name, goal: describe } = texts.achievementNames[id];
        const progress = done ? '✓' : `${app.formatNumber(current)} / ${app.formatNumber(goal)}`;
        return el(
          'li',
          { className: done ? 'done' : '' },
          el('div', {}, el('strong', {}, name), el('span', {}, describe(app.formatNumber(goal)))),
          el('span', { className: 'progress' }, progress),
        );
      }),
    );
  }

  /** Zeichnet die Tasten. Alles ergibt sich aus der Uhrzeit, nicht aus der Zahl der Bilder. */
  function draw(): void {
    const now = app.now();
    keys.forEach((view, index) => {
      const readyAt = app.keyboard.readyAt[index] ?? 0;
      const left = cooldownLeft(app.keyboard, index, now);
      const pressedAt = readyAt - keyboardConfig.cooldownMs;
      drawKey(view.context, {
        letter: keyLetters[index % keyLetters.length] ?? '',
        sincePress: readyAt === 0 ? Infinity : now - pressedAt,
        cooldownMs: keyboardConfig.cooldownMs,
        reward: view.reward,
        seed: pressedAt,
        reducedMotion: reducedMotion.matches,
      });
      const ready = left === 0;
      const label = ready
        ? texts.ready
        : texts.secondsLeft(app.formatNumber(Math.ceil(left / 100) / 10, 1));
      if (view.status.textContent !== label) {
        view.status.textContent = label;
        view.root.classList.toggle('ready', ready);
        view.root.setAttribute('aria-disabled', String(!ready));
      }
    });
    frame = requestAnimationFrame(draw);
  }

  update();
  let frame = requestAnimationFrame(draw);

  return {
    root,
    focus: keys[0]?.root,
    dispose: () => {
      cancelAnimationFrame(frame);
      clearTimeout(toastTimer);
      tree.dispose();
    },
  };
}
