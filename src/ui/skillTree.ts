import { keyboardConfig, keyboardUpgrades, type UpgradeId } from '../data/keyboard';
import { nextCost, upgradeLevel, upgradeStatus, type KeyboardState } from '../logic/keyboard';
import type { App } from './app';
import { button, el } from './dom';
import { icon, type IconName } from './icons';
import { pixelImage } from './pixelArt';

type NodeId = UpgradeId | 'start';

const nodeIcons: Record<NodeId, IconName> = {
  start: 'key',
  moreMoney: 'coins',
  secondKey: 'keys',
  future: 'lock',
};

interface SkillTree {
  root: HTMLElement;
  update(state: KeyboardState): void;
  dispose(): void;
}

/** Baut den Skilltree aus den Daten auf. Neue Upgrades brauchen Daten, Texte, Symbol und Platz im CSS. */
export function createSkillTree(app: App, onBuy: (id: UpgradeId) => void): SkillTree {
  const { texts } = app;
  const { unlimitedMoney } = app.settings;
  let selected: NodeId = 'moreMoney';
  let current = app.keyboard;

  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.classList.add('tree-lines');
  lines.setAttribute('aria-hidden', 'true');

  const nameOf = (id: NodeId): string => (id === 'start' ? texts.firstKey : texts.upgrades[id].name);

  const createNode = (id: NodeId, levels: number) => {
    const tile = el('span', { className: 'tile' }, icon(nodeIcons[id]));
    const pips = el('span', { className: 'pips' }, ...Array.from({ length: levels }, () => el('i')));
    const root = el(
      'button',
      { type: 'button', className: `node node-${id}` },
      tile,
      el('span', { className: 'node-name' }, nameOf(id)),
      pips,
    );
    root.addEventListener('click', () => {
      selected = id;
      update(current);
    });
    return { id, root, tile, pips };
  };

  const start = createNode('start', 0);
  const upgrades = keyboardUpgrades.map(({ id, costs }) => createNode(id, costs.length));
  const tree = el('div', { className: 'tree' }, start.root, ...upgrades.map(({ root }) => root));
  tree.prepend(lines);

  const title = el('h3', {});
  const effect = el('p', {});
  const level = el('p', { className: 'detail-level' });
  const cost = el('p', { className: 'price' });
  const state = el('p', { className: 'detail-state' });
  const buy = button(texts.buy, 'button accent', () => {
    if (selected !== 'start') {
      onBuy(selected);
    }
  });
  const detail = el('div', { className: 'detail' }, title, effect, level, cost, state, buy);

  function drawLines(): void {
    lines.replaceChildren();
    const connect = (from: HTMLElement, to: HTMLElement, active: boolean): void => {
      const x1 = from.offsetLeft + from.offsetWidth / 2;
      const y1 = from.offsetTop + from.offsetHeight / 2;
      const x2 = to.offsetLeft + to.offsetWidth / 2;
      const y2 = to.offsetTop + to.offsetHeight / 2;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x1} ${y1}L${x2} ${y2}`);
      path.classList.toggle('active', active);
      lines.append(path);
    };
    keyboardUpgrades.forEach((upgrade, index) => {
      const target = upgrades[index];
      if (!target) {
        return;
      }
      const active = upgradeLevel(current, upgrade.id) > 0;
      const parents = upgrades.filter(({ id }) => upgrade.requires.some((required) => required === id));
      for (const parent of parents.length > 0 ? parents : [start]) {
        connect(parent.tile, target.tile, active);
      }
    });
  }

  const observer = new ResizeObserver(drawLines);
  observer.observe(tree);

  function update(next: KeyboardState): void {
    current = next;
    start.root.dataset.status = 'maxed';
    for (const { id, root, pips } of upgrades) {
      if (id === 'start') {
        continue;
      }
      const owned = upgradeLevel(current, id);
      root.dataset.status = upgradeStatus(current, id, unlimitedMoney);
      root.dataset.owned = String(owned > 0);
      [...pips.children].forEach((pip, index) => pip.classList.toggle('on', index < owned));
    }
    for (const { id, root } of [start, ...upgrades]) {
      root.setAttribute('aria-pressed', String(id === selected));
    }
    updateDetail();
    drawLines();
  }

  function updateDetail(): void {
    title.textContent = nameOf(selected);
    if (selected === 'start') {
      effect.textContent = texts.firstKeyEffect;
      level.hidden = cost.hidden = buy.hidden = true;
      state.textContent = texts.owned;
      state.hidden = false;
      return;
    }
    const id = selected;
    const status = upgradeStatus(current, id, unlimitedMoney);
    const price = nextCost(current, id);
    const levels = keyboardUpgrades.find((upgrade) => upgrade.id === id)?.costs.length ?? 0;
    effect.textContent = texts.upgrades[id].effect(app.formatNumber(keyboardConfig.rewardPerLevel));
    level.hidden = levels < 2;
    level.textContent = texts.level(upgradeLevel(current, id), levels);
    cost.hidden = price === undefined;
    cost.replaceChildren(pixelImage('coin'), `${texts.cost}: ${app.formatNumber(price ?? 0)}`);
    buy.hidden = price === undefined || status === 'locked';
    buy.setAttribute('aria-disabled', String(status !== 'available'));
    const messages = {
      planned: texts.planned,
      locked: texts.locked,
      maxed: texts.owned,
      available: '',
      tooExpensive: texts.missing(app.formatNumber((price ?? 0) - current.money)),
    };
    state.textContent = messages[status];
    state.hidden = status === 'available';
  }

  return { root: el('div', { className: 'skilltree' }, tree, detail), update, dispose: () => observer.disconnect() };
}
