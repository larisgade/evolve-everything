import {
  branches,
  keyboardConfig,
  keyboardUpgrades,
  type UpgradeDefinition,
  type UpgradeId,
} from '../data/keyboard';
import {
  buyUpgrade,
  findUpgrade,
  hasUpgrade,
  nextCost,
  roundMoney,
  upgradeLevel,
  upgradeStatus,
} from '../logic/keyboard';
import type { App, Screen } from './app';
import { button, el } from './dom';
import { gameHeader } from './gameHeader';
import { icon } from './icons';
import { createKeyboardBoard } from './keyboardBoard';
import { pixelImage } from './pixelArt';

// Maße des Skilltrees in CSS-Pixeln
const branchWidth = 134;
const slotSpread = 60;
const rowHeight = 88;
const rootY = 36;
const titleY = 108;
const firstRowY = 156;
const treeWidth = branches.length * branchWidth;
const treeHeight = firstRowY + 4 * rowHeight + 62;
const rootX = treeWidth / 2;

type Point = [number, number];

function positionOf({ branch, slot }: UpgradeDefinition): Point {
  if (branch === 'trunk') {
    return [rootX + branchWidth, rootY];
  }
  const center = branches.indexOf(branch) * branchWidth + branchWidth / 2;
  return [center + (slot[0] - 0.5) * slotSpread, firstRowY + slot[1] * rowHeight];
}

export function skillTreeScreen(app: App): Screen {
  const { texts } = app;
  const { unlimitedMoney } = app.settings;
  let selected: UpgradeId = cheapestOpen() ?? 'moreMoney';

  const header = gameHeader(app, texts.keyboard, () => app.show('keyboard'));
  const board = createKeyboardBoard(app);

  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.setAttribute('viewBox', `0 0 ${treeWidth} ${treeHeight}`);
  lines.setAttribute('aria-hidden', 'true');
  const connections = keyboardUpgrades.flatMap((upgrade) => {
    const inBranch = upgrade.requires.filter((id) => findUpgrade(id).branch === upgrade.branch);
    const paths: { from?: UpgradeId; to: UpgradeId; cross: boolean; d: string }[] = upgrade.requires.map(
      (from) => {
        const cross = findUpgrade(from).branch !== upgrade.branch;
        return { from, to: upgrade.id, cross, d: linePath(positionOf(findUpgrade(from)), positionOf(upgrade), cross) };
      },
    );
    if (inBranch.length === 0) {
      paths.push({ to: upgrade.id, cross: false, d: rootPath(upgrade) });
    }
    return paths.map(({ d, ...connection }) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      lines.append(path);
      return { ...connection, path };
    });
  });

  const nodes = keyboardUpgrades.map((upgrade) => {
    const [x, y] = positionOf(upgrade);
    const price = el('span', { className: 'node-price' });
    const node = el(
      'button',
      { type: 'button', className: 'node', title: texts.upgrades[upgrade.id].name },
      el('span', { className: 'tile' }, icon(upgrade.id)),
      price,
    );
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.dataset.upgrade = upgrade.id;
    node.addEventListener('click', () => {
      selected = upgrade.id;
      update();
    });
    return { id: upgrade.id, node, price };
  });

  const start = el('div', { className: 'node start-node' }, el('span', { className: 'tile' }, icon('key')));
  start.style.left = `${rootX}px`;
  start.style.top = `${rootY}px`;
  const titles = branches.map((branch, index) => {
    const title = el('span', { className: 'branch-title' }, texts.branches[branch]);
    title.style.left = `${(index + 0.5) * branchWidth}px`;
    title.style.top = `${titleY}px`;
    return title;
  });
  const tree = el('div', { className: 'tree' }, start, ...titles, ...nodes.map(({ node }) => node));
  tree.prepend(lines);
  tree.style.width = `${treeWidth}px`;
  tree.style.height = `${treeHeight}px`;

  const title = el('h2', {});
  const text = el('p', {});
  const effects = el('ul', { className: 'effects' });
  const needs = el('div', { className: 'needs' });
  const level = el('p', { className: 'muted' });
  const state = el('p', { className: 'price' });
  const buy = button(texts.buy, 'button accent', () => {
    const next = buyUpgrade(app.keyboard, selected, unlimitedMoney);
    if (next === app.keyboard) {
      return;
    }
    app.setKeyboard(next);
    if (selected === 'ultimate') {
      app.celebrationAt = app.now();
      app.show('keyboard');
      return;
    }
    update();
  });
  const detail = el(
    'aside',
    { className: 'detail' },
    el('div', { className: 'detail-preview' }, board.root),
    el('div', { className: 'detail-text' }, title, text, effects, level, needs, state, buy),
  );
  detail.setAttribute('aria-live', 'polite');

  function cheapestOpen(): UpgradeId | undefined {
    return keyboardUpgrades
      .filter(({ id }) => !['locked', 'maxed'].includes(upgradeStatus(app.keyboard, id, unlimitedMoney)))
      .map(({ id }) => ({ id, cost: nextCost(app.keyboard, id) ?? Infinity }))
      .sort((a, b) => a.cost - b.cost)[0]?.id;
  }

  /** Geld ändert sich durch die Automatik auch hier, deshalb getrennt vom Rest. */
  function updateStatus(): void {
    header.update();
    for (const { id, node, price } of nodes) {
      const status = upgradeStatus(app.keyboard, id, unlimitedMoney);
      const cost = nextCost(app.keyboard, id);
      const label = cost === undefined ? '✓' : app.formatNumber(cost);
      if (node.dataset.status !== status || price.textContent !== label) {
        node.dataset.status = status;
        price.textContent = label;
        const name = texts.upgrades[id].name;
        node.setAttribute('aria-label', cost === undefined ? `${name}, ${texts.owned}` : `${name}, ${texts.cost} ${label}`);
      }
      node.dataset.owned = String(hasUpgrade(app.keyboard, id));
    }
    const status = upgradeStatus(app.keyboard, selected, unlimitedMoney);
    const cost = nextCost(app.keyboard, selected);
    const missing = roundMoney((cost ?? 0) - app.keyboard.money);
    const signature = `${selected}/${status}/${cost}/${status === 'tooExpensive' ? missing : ''}`;
    if (state.dataset.signature !== signature) {
      state.dataset.signature = signature;
      if (cost === undefined) {
        state.replaceChildren(icon('check'), texts.owned);
      } else {
        state.replaceChildren(pixelImage('coin'), `${texts.cost}: ${app.formatNumber(cost)}`);
        if (status === 'tooExpensive') {
          state.append(el('span', { className: 'muted' }, texts.missing(app.formatMoney(missing < 1000 ? missing : Math.ceil(missing)))));
        }
      }
      buy.hidden = cost === undefined;
      buy.setAttribute('aria-disabled', String(status !== 'available'));
    }
  }

  /** Nach Auswahl oder Kauf. */
  function update(): void {
    const { keyboard } = app;
    const upgrade = findUpgrade(selected);
    title.textContent = texts.upgrades[selected].name;
    text.textContent = texts.upgrades[selected].text;
    effects.replaceChildren(...effectTexts(app, upgrade).map((effect) => el('li', {}, effect)));
    effects.hidden = effects.childElementCount === 0;
    level.hidden = upgrade.costs.length < 2;
    level.textContent = texts.level(upgradeLevel(keyboard, selected), upgrade.costs.length);
    needs.hidden = upgrade.requires.length === 0 || hasUpgrade(keyboard, selected);
    needs.replaceChildren(
      el('span', { className: 'muted' }, texts.needs),
      ...upgrade.requires.map((id) => {
        const met = hasUpgrade(keyboard, id);
        const need = button(
          texts.upgrades[id].name,
          met ? 'need met' : 'need',
          () => {
            selected = id;
            update();
          },
          met ? 'check' : 'lock',
        );
        return need;
      }),
    );
    for (const { id, node } of nodes) {
      node.setAttribute('aria-pressed', String(id === selected));
    }
    for (const { from, to, cross, path } of connections) {
      const related = from === selected || to === selected;
      path.setAttribute(
        'class',
        [cross ? 'cross' : '', related ? 'related' : '', hasUpgrade(keyboard, to) ? 'active' : ''].join(' ').trim(),
      );
    }
    updateStatus();
  }

  update();
  const timer = window.setInterval(updateStatus, 250);
  const scroller = el('section', { className: 'tree-scroll', ariaLabel: texts.skillTree }, tree);
  scroller.tabIndex = 0;
  return {
    root: el('div', { className: 'skills' }, header.root, scroller, detail),
    onOpen: () => {
      // Auf kleinen Bildschirmen das gewählte Upgrade in die Mitte holen
      const [x, y] = positionOf(findUpgrade(selected));
      scroller.scrollTo(x - scroller.clientWidth / 2, y - scroller.clientHeight / 2);
      nodes.find(({ id }) => id === selected)?.node.focus({ preventScroll: true });
    },
    onAutomation: (events) => board.show(events),
    dispose: () => {
      clearInterval(timer);
      board.dispose();
    },
  };
}

function effectTexts(app: App, { id, clickBonus, cooldownCut }: UpgradeDefinition): string[] {
  const { texts } = app;
  const percent = (value: number): string => app.formatNumber(value * 100);
  return [
    ...(id === 'moreMoney' ? [texts.rewardBonus(app.formatNumber(keyboardConfig.rewardPerLevel))] : []),
    ...(clickBonus ? [texts.clickBonus(percent(clickBonus))] : []),
    ...(cooldownCut ? [texts.cooldownCut(percent(cooldownCut))] : []),
  ];
}

function linePath([x1, y1]: Point, [x2, y2]: Point, cross: boolean): string {
  if (cross) {
    // Liegen beide auf einer Höhe, macht die Linie einen Bogen unter den Kacheln dazwischen.
    const middle = y1 === y2 ? y1 + rowHeight * 0.68 : (y1 + y2) / 2;
    return `M${x1} ${y1}C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}`;
  }
  return x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
}

/** Vom Startknoten über eine gemeinsame Schiene in den Zweig. */
function rootPath(upgrade: UpgradeDefinition): string {
  const [x, y] = positionOf(upgrade);
  if (upgrade.branch === 'trunk') {
    return `M${rootX} ${rootY}H${x}`;
  }
  const rail = titleY - 26;
  return `M${rootX} ${rootY}V${rail}H${x}V${y}`;
}
