import { keyboardConfig, keyboardUpgrades, type UpgradeId } from '../data/keyboard';
import { nextCost, upgradeLevel, upgradeStatus, type KeyboardState } from '../logic/keyboard';
import type { App } from './app';
import { el } from './dom';
import { pixelImage, type PixelImage } from './pixelArt';

const icons: Record<UpgradeId, PixelImage> = {
  moreMoney: 'coin',
  secondKey: 'key',
  future: 'future',
};

interface SkillTree {
  root: HTMLElement;
  update(state: KeyboardState): void;
  dispose(): void;
}

/** Baut den Skilltree aus den Daten auf. Neue Upgrades brauchen nur Daten, Texte und einen Platz im CSS. */
export function createSkillTree(app: App, onBuy: (id: UpgradeId) => void): SkillTree {
  const { texts } = app;
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.classList.add('tree-lines');
  lines.setAttribute('aria-hidden', 'true');

  const start = el(
    'div',
    { className: 'node node-start' },
    pixelImage('key'),
    el('strong', {}, texts.firstKey),
    el('span', { className: 'node-state' }, texts.owned),
  );
  start.dataset.status = 'maxed';

  const nodes = keyboardUpgrades.map((upgrade) => {
    const { name, effect } = texts.upgrades[upgrade.id];
    const pips = el('span', { className: 'pips' }, ...upgrade.costs.map(() => el('i')));
    const level = el('span', { className: 'visually-hidden' });
    const state = el('span', { className: 'node-state' });
    const root = el(
      'button',
      { type: 'button', className: `node node-${upgrade.id}` },
      pixelImage(icons[upgrade.id]),
      el('strong', {}, name),
      el('span', { className: 'node-effect' }, effect(app.formatNumber(keyboardConfig.rewardPerLevel))),
      pips,
      level,
      state,
    );
    root.addEventListener('click', () => onBuy(upgrade.id));
    return { upgrade, root, pips, level, state };
  });

  const tree = el('div', { className: 'tree' }, start, ...nodes.map(({ root }) => root));
  tree.prepend(lines);

  function drawLines(): void {
    lines.replaceChildren();
    const connect = (from: HTMLElement, to: HTMLElement): void => {
      const x1 = from.offsetLeft + from.offsetWidth / 2;
      const y1 = from.offsetTop + from.offsetHeight;
      const x2 = to.offsetLeft + to.offsetWidth / 2;
      const middle = (y1 + to.offsetTop) / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x1} ${y1}V${middle}H${x2}V${to.offsetTop}`);
      path.classList.toggle('active', to.dataset.owned === 'true');
      lines.append(path);
    };
    for (const { upgrade, root } of nodes) {
      const parents = nodes.filter((node) => upgrade.requires.includes(node.upgrade.id));
      if (parents.length === 0) {
        connect(start, root);
      }
      for (const parent of parents) {
        connect(parent.root, root);
      }
    }
  }

  const observer = new ResizeObserver(drawLines);
  observer.observe(tree);

  function update(state: KeyboardState): void {
    for (const { upgrade, root, pips, level, state: label } of nodes) {
      const status = upgradeStatus(state, upgrade.id);
      const owned = upgradeLevel(state, upgrade.id);
      const cost = nextCost(state, upgrade.id) ?? 0;
      root.dataset.status = status;
      root.dataset.owned = String(owned > 0);
      root.setAttribute('aria-disabled', String(status !== 'available'));
      [...pips.children].forEach((pip, index) => pip.classList.toggle('on', index < owned));
      level.textContent = upgrade.costs.length > 1 ? texts.level(owned, upgrade.costs.length) : '';
      const price = el('span', { className: 'price' }, pixelImage('coin'), app.formatNumber(cost));
      switch (status) {
        case 'planned':
          label.replaceChildren(texts.planned);
          break;
        case 'locked':
          label.replaceChildren(texts.locked);
          break;
        case 'maxed':
          label.replaceChildren(texts.owned);
          break;
        case 'available':
          label.replaceChildren(price, texts.buy);
          break;
        case 'tooExpensive':
          label.replaceChildren(price, texts.missing(app.formatNumber(cost - state.money)));
          break;
      }
    }
    drawLines();
  }

  return { root: tree, update, dispose: () => observer.disconnect() };
}
