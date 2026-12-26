import { cubeAchievements, cubeShop, cubeSize } from '../logic/cube';
import { achievements, upgradeProgress } from '../logic/keyboard';
import type { Settings } from '../logic/save';
import type { App, Screen } from './app';
import { confirmDialog } from './confirmDialog';
import { button, el, page } from './dom';
import { icon } from './icons';

const backToMenu = (app: App): HTMLButtonElement =>
  button(app.texts.back, 'button', () => app.show('menu'));

/** Seite mit Überschrift, Inhalt im Rahmen und Zurück-Knopf. */
function infoPage(
  title: string,
  back: HTMLButtonElement,
  ...content: HTMLElement[]
): Screen {
  return {
    root: page('pixels', 'info', el('h1', {}, title), el('div', { className: 'panel' }, ...content), back),
    focus: back,
  };
}

export function achievementScreen(app: App): Screen {
  const { texts, formatNumber } = app;
  const item = ({ id, current, goal, done }: ReturnType<typeof achievements | typeof cubeAchievements>[number]) => {
    const { name, goal: describe } = texts.achievementNames[id];
    const progress = el('span', { className: 'value' });
    if (done) {
      progress.append(icon('check'), el('span', { className: 'visually-hidden' }, texts.achievementDone));
    } else {
      progress.append(`${app.formatMoney(current)} / ${formatNumber(goal)}`);
    }
    return el(
      'li',
      { className: done ? 'done' : '' },
      icon('trophy'),
      el('div', {}, el('strong', {}, name), el('span', {}, describe(formatNumber(goal)))),
      progress,
    );
  };
  const list = (items: HTMLElement[]): HTMLElement => el('ul', { className: 'achievements' }, ...items);
  return infoPage(
    texts.achievements,
    backToMenu(app),
    el('h2', {}, texts.keyboard),
    list(achievements(app.keyboard).map(item)),
    el('h2', {}, texts.cube),
    list(cubeAchievements(app.cube).map(item)),
  );
}

export function statisticsScreen(app: App): Screen {
  const { texts, formatNumber, keyboard, cube, settings } = app;
  const list = (entries: [string, string][]): HTMLElement =>
    el(
      'dl',
      { className: 'statistics' },
      ...entries.map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))),
    );
  const common = (
    { money, totalEarned }: { money: number; totalEarned: number },
    { bought, total }: ReturnType<typeof upgradeProgress>,
    goals: readonly { done: boolean }[],
  ): [string, string][] => [
    [texts.money, settings.unlimitedMoney ? '∞' : app.formatMoney(money)],
    [texts.totalEarned, app.formatMoney(totalEarned)],
    [texts.boughtUpgrades, `${bought} / ${total}`],
    [texts.achievements, `${goals.filter(({ done }) => done).length} / ${goals.length}`],
  ];
  const size = cubeSize(cube);
  return infoPage(
    texts.statistics,
    backToMenu(app),
    el('h2', {}, texts.keyboard),
    list([
      ...common(keyboard, upgradeProgress(keyboard), achievements(keyboard)),
      [texts.presses, formatNumber(keyboard.presses)],
    ]),
    el('h2', {}, texts.cube),
    list([
      ...common(cube, cubeShop.upgradeProgress(cube), cubeAchievements(cube)),
      [texts.turns, formatNumber(cube.turns)],
      [texts.solves, formatNumber(cube.solves)],
      [texts.cubeSize, `${size} × ${size} × ${size}`],
    ]),
  );
}

export function settingsScreen(app: App): Screen {
  const { texts, settings } = app;
  const unlimited = el('input', {
    type: 'checkbox',
    id: 'unlimited',
    checked: settings.unlimitedMoney,
  });
  unlimited.setAttribute('role', 'switch');
  unlimited.setAttribute('aria-describedby', 'unlimited-hint');
  unlimited.addEventListener('change', () => {
    app.changeSettings({ unlimitedMoney: unlimited.checked });
    document.getElementById('unlimited')?.focus();
  });
  const dialog = confirmDialog(app, texts.resetQuestion, texts.resetText, () => app.resetProgress());
  const { settingsFrom } = app;
  const inGame = settingsFrom !== 'menu';
  const screen = infoPage(
    texts.settings,
    button(
      inGame ? texts.backToGame : texts.back,
      inGame ? 'button accent' : 'button',
      () => app.show(settingsFrom),
    ),
    ...(inGame ? [gameActions(app)] : []),
    stepper(app, texts.language, 'language', [
      ['de', 'Deutsch'],
      ['en', 'English'],
    ]),
    stepper(app, texts.theme, 'theme', [
      ['light', texts.light],
      ['dark', texts.dark],
    ]),
    el('h2', {}, texts.testing),
    el(
      'label',
      { className: 'setting', htmlFor: 'unlimited' },
      el(
        'span',
        {},
        texts.unlimitedMoney,
        el('small', { id: 'unlimited-hint' }, texts.unlimitedMoneyHint),
      ),
      unlimited,
    ),
    button(texts.reset, 'button reset', () => dialog.showModal()),
  );
  screen.root.append(dialog);
  return screen;
}

/** Nur aus dem Spiel heraus: speichern und zurück zur Lobby. */
function gameActions(app: App): HTMLElement {
  const { texts } = app;
  return el(
    'div',
    { className: 'game-actions' },
    button(texts.save, 'button', () => app.saveNow(), 'save'),
    button(texts.lobby, 'button', () => app.show('menu'), 'exit'),
    el('small', {}, texts.saveHint),
  );
}

/** Auswahl mit Pfeilen links und rechts. */
function stepper<K extends 'language' | 'theme'>(
  app: App,
  title: string,
  name: K,
  options: [Settings[K], string][],
): HTMLElement {
  const index = options.findIndex(([value]) => value === app.settings[name]);
  const arrow = (direction: 'previous' | 'next', step: number): HTMLButtonElement => {
    const id = `${name}-${direction}`;
    const element = button(
      `${title}: ${app.texts[direction]}`,
      'arrow',
      () => {
        const next = options[(index + step + options.length) % options.length];
        if (next) {
          app.changeSettings({ [name]: next[0] });
          // Die Seite wurde neu aufgebaut, der Fokus soll auf dem Pfeil bleiben.
          document.getElementById(id)?.focus();
        }
      },
      direction,
    );
    element.id = id;
    return element;
  };
  const value = el('span', { className: 'stepper-value' }, options[index]?.[1] ?? '');
  value.setAttribute('role', 'status');
  return el(
    'div',
    { className: 'setting' },
    el('span', {}, title),
    el('div', { className: 'stepper' }, arrow('previous', -1), value, arrow('next', 1)),
  );
}
