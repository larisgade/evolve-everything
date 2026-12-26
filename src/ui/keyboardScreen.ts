import {
  availableUpgrades,
  comboReward,
  cooldownLeft,
  cooldownMs,
  hasUpgrade,
  isConnected,
  ownedKeys,
  plugIn,
  pressKey,
  rewardPerPress,
} from '../logic/keyboard';
import type { App, Screen } from './app';
import { button, el } from './dom';
import { createKeyboardBoard } from './keyboardBoard';
import { celebrationMs } from './pixelEffects';
import { gameHeader } from './gameHeader';

export function keyboardScreen(app: App): Screen {
  const { texts } = app;
  const { unlimitedMoney } = app.settings;
  const header = gameHeader(app, texts.keyboard, () => app.show('menu'), () => app.keyboard.money);
  const board = createKeyboardBoard(app, { onPress: press, onPlugIn: connect });
  const facts = el('p', { className: 'facts' });
  const combo = el('p', { className: 'combo' });
  const badge = el('span', { className: 'badge' });
  const openTree = button(texts.skillTree, 'button accent', () => app.show('skilltree'), 'tree');
  openTree.append(badge);
  const hint = el('p', { className: 'hint', role: 'status' }, texts.plugHint);
  const banner = el('p', { className: 'celebration', role: 'status' });

  function connect(): void {
    app.setKeyboard(plugIn(app.keyboard));
    update();
    board.focusFirstKey();
  }

  function press(key: string): void {
    if (!isConnected(app.keyboard)) {
      board.nudgePlug();
      return;
    }
    const { state, events } = pressKey(app.keyboard, key, app.now());
    if (events.length > 0) {
      app.setKeyboard(state);
      board.show(events);
      update();
    }
  }

  function update(): void {
    const { keyboard } = app;
    const now = app.now();
    header.update();
    const keys = ownedKeys(keyboard);
    const ready = keys.filter(({ id }) => cooldownLeft(keyboard, id, now) === 0).length;
    const items = [
      texts.perPress(app.formatMoney(rewardPerPress(keyboard))),
      texts.cooldown(app.formatNumber(cooldownMs(keyboard) / 1000, 1)),
      texts.readyKeys(app.formatNumber(ready), app.formatNumber(keys.length)),
    ];
    if (facts.childElementCount !== items.length) {
      facts.replaceChildren(...items.map((item) => el('span', {}, item)));
    }
    items.forEach((item, index) => {
      const element = facts.children[index];
      if (element && element.textContent !== item) {
        element.textContent = item;
      }
    });

    hint.hidden = isConnected(keyboard);
    combo.hidden = !hasUpgrade(keyboard, 'combos');
    if (keyboard.combo) {
      const { keys: comboKeys, progress } = keyboard.combo;
      const signature = `${comboKeys.join()}/${progress}/${rewardPerPress(keyboard)}`;
      if (combo.dataset.signature !== signature) {
        combo.dataset.signature = signature;
        const labels = new Map(keys.map(({ id, label }) => [id, label || id]));
        combo.replaceChildren(
          `${texts.combo}:`,
          ...comboKeys.map((id, index) =>
            el('kbd', { className: index < progress ? 'done' : '' }, labels.get(id) ?? id),
          ),
          el(
            'strong',
            {},
            `+${app.formatMoney(comboReward(keyboard))}`,
          ),
        );
      }
    }

    const available = availableUpgrades(keyboard, unlimitedMoney);
    badge.textContent = String(available);
    badge.hidden = available === 0;
    badge.setAttribute('aria-label', texts.availableUpgrades(available));

    const celebrating = now - app.celebrationAt < celebrationMs;
    banner.classList.toggle('visible', celebrating);
    if (celebrating) {
      banner.textContent = texts.celebration;
    }
  }

  update();
  const timer = window.setInterval(update, 100);
  const root = el(
    'div',
    { className: 'game' },
    header.root,
    el('section', { className: 'stage', ariaLabel: texts.keyboard }, board.root, hint, banner),
    el('footer', {}, facts, combo, openTree),
  );

  return {
    root,
    onOpen: () => board.focusFirstKey(),
    onAutomation: (events) => {
      board.show(events);
      update();
    },
    dispose: () => {
      clearInterval(timer);
      board.dispose();
    },
  };
}
