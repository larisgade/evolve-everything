import type { Upgrade } from '../data/upgrade';
import { roundMoney, type createShop, type Wallet } from '../logic/shop';
import type { App, Screen, ScreenId } from './app';
import { button, el } from './dom';
import { gameHeader } from './gameHeader';
import { icon, type IconName } from './icons';
import { pixelImage } from './pixelArt';
import type { UpgradeText } from './upgradeTexts';

// Maße des Skilltrees in CSS-Pixeln
const branchWidth = 134;
const slotSpread = 60;
const rowHeight = 88;
const rootY = 36;
const titleY = 108;
const firstRowY = 156;
const treeHeight = firstRowY + 4 * rowHeight + 62;

type Point = [number, number];

/** Was der Skilltree über ein Objekt wissen muss. */
export interface TreeObject<Id extends string, State extends Wallet<Id>> {
  title: string;
  /** Bildschirm des Objekts, dorthin geht es zurück. */
  screen: ScreenId;
  startIcon: IconName;
  branches: readonly { id: string; name: string }[];
  upgrades: readonly Upgrade<Id>[];
  texts: Record<Id, UpgradeText>;
  shop: Omit<ReturnType<typeof createShop<Id>>, 'buyUpgrade'> & {
    buyUpgrade(state: State, id: Id, unlimitedMoney?: boolean): State;
  };
  /** Zusätzliches Geld je Stufe von „Mehr Geld“, schon als Text. */
  rewardBonus: string;
  /** Kauft man das, folgt das große Finale. */
  finale: Id;
  getState(): State;
  setState(state: State): void;
  preview: Pick<Screen, 'root' | 'dispose' | 'onAutomation' | 'onCubeAutomation'>;
}

export function skillTreeScreen<Id extends IconName, State extends Wallet<Id>>(
  app: App,
  object: TreeObject<Id, State>,
): Screen {
  const { texts } = app;
  const { unlimitedMoney } = app.settings;
  const { branches, upgrades, preview } = object;
  const { findUpgrade, hasUpgrade, nextCost, upgradeLevel, upgradeStatus } = object.shop;
  const treeWidth = branches.length * branchWidth;
  const rootX = treeWidth / 2;
  let selected: Id = cheapestOpen() ?? object.finale;

  const header = gameHeader(
    app,
    object.title,
    () => app.show(object.screen),
    () => object.getState().money,
  );

  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.setAttribute('viewBox', `0 0 ${treeWidth} ${treeHeight}`);
  lines.setAttribute('aria-hidden', 'true');
  const connections = upgrades.flatMap((upgrade) => {
    const inBranch = upgrade.requires.filter((id) => findUpgrade(id).branch === upgrade.branch);
    const paths: { from?: Id; to: Id; cross: boolean; d: string }[] = upgrade.requires.map(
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

  const nodes = upgrades.map((upgrade) => {
    const [x, y] = positionOf(upgrade);
    const price = el('span', { className: 'node-price' });
    const node = el(
      'button',
      { type: 'button', className: 'node', title: object.texts[upgrade.id].name },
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

  const start = el('div', { className: 'node start-node' }, el('span', { className: 'tile' }, icon(object.startIcon)));
  start.style.left = `${rootX}px`;
  start.style.top = `${rootY}px`;
  const titles = branches.map(({ name }, index) => {
    const title = el('span', { className: 'branch-title' }, name);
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
  const priceLine = el('p', { className: 'price' });
  const buy = button(texts.buy, 'button accent', () => {
    const before = object.getState();
    const next = object.shop.buyUpgrade(before, selected, unlimitedMoney);
    if (next === before) {
      return;
    }
    object.setState(next);
    if (selected === object.finale) {
      app.celebrationAt = app.now();
      app.show(object.screen);
      return;
    }
    update();
  });
  const detail = el(
    'aside',
    { className: 'detail' },
    el('div', { className: 'detail-preview' }, preview.root),
    el('div', { className: 'detail-text' }, title, text, effects, level, needs, priceLine, buy),
  );
  detail.setAttribute('aria-live', 'polite');

  function positionOf({ branch, slot }: Upgrade<Id>): Point {
    const index = branches.findIndex(({ id }) => id === branch);
    if (index < 0) {
      return [rootX + branchWidth, rootY];
    }
    const center = index * branchWidth + branchWidth / 2;
    return [center + (slot[0] - 0.5) * slotSpread, firstRowY + slot[1] * rowHeight];
  }

  /** Vom Startknoten über eine gemeinsame Schiene in den Zweig. */
  function rootPath(upgrade: Upgrade<Id>): string {
    const [x, y] = positionOf(upgrade);
    if (upgrade.branch === 'trunk') {
      return `M${rootX} ${rootY}H${x}`;
    }
    const rail = titleY - 26;
    return `M${rootX} ${rootY}V${rail}H${x}V${y}`;
  }

  function effectTexts({ id, clickBonus, cooldownCut }: Upgrade<Id>): string[] {
    const percent = (value: number): string => app.formatNumber(value * 100);
    return [
      ...(id === 'moreMoney' ? [object.rewardBonus] : []),
      ...(clickBonus ? [texts.clickBonus(percent(clickBonus))] : []),
      ...(cooldownCut ? [texts.cooldownCut(percent(cooldownCut))] : []),
    ];
  }

  function cheapestOpen(): Id | undefined {
    return upgrades
      .filter(({ id }) => !['locked', 'maxed'].includes(upgradeStatus(object.getState(), id, unlimitedMoney)))
      .map(({ id }) => ({ id, cost: nextCost(object.getState(), id) ?? Infinity }))
      .sort((a, b) => a.cost - b.cost)[0]?.id;
  }

  /** Geld ändert sich durch die Automatik auch hier, deshalb getrennt vom Rest. */
  function updateStatus(): void {
    header.update();
    for (const { id, node, price } of nodes) {
      const status = upgradeStatus(object.getState(), id, unlimitedMoney);
      const cost = nextCost(object.getState(), id);
      const label = cost === undefined ? '✓' : app.formatNumber(cost);
      if (node.dataset.status !== status || price.textContent !== label) {
        node.dataset.status = status;
        price.textContent = label;
        const name = object.texts[id].name;
        node.setAttribute('aria-label', cost === undefined ? `${name}, ${texts.owned}` : `${name}, ${texts.cost} ${label}`);
      }
      node.dataset.owned = String(hasUpgrade(object.getState(), id));
    }
    const status = upgradeStatus(object.getState(), selected, unlimitedMoney);
    const cost = nextCost(object.getState(), selected);
    const missing = roundMoney((cost ?? 0) - object.getState().money);
    const signature = `${selected}/${status}/${cost}/${status === 'tooExpensive' ? missing : ''}`;
    if (priceLine.dataset.signature !== signature) {
      priceLine.dataset.signature = signature;
      if (cost === undefined) {
        priceLine.replaceChildren(icon('check'), texts.owned);
      } else {
        priceLine.replaceChildren(pixelImage('coin'), `${texts.cost}: ${app.formatNumber(cost)}`);
        if (status === 'tooExpensive') {
          priceLine.append(el('span', { className: 'muted' }, texts.missing(app.formatMoney(missing < 1000 ? missing : Math.ceil(missing)))));
        }
      }
      buy.hidden = cost === undefined;
      buy.setAttribute('aria-disabled', String(status !== 'available'));
    }
  }

  /** Nach Auswahl oder Kauf. */
  function update(): void {
    const state = object.getState();
    const upgrade = findUpgrade(selected);
    title.textContent = object.texts[selected].name;
    text.textContent = object.texts[selected].text;
    effects.replaceChildren(...effectTexts(upgrade).map((effect) => el('li', {}, effect)));
    effects.hidden = effects.childElementCount === 0;
    level.hidden = upgrade.costs.length < 2;
    level.textContent = texts.level(upgradeLevel(state, selected), upgrade.costs.length);
    needs.hidden = upgrade.requires.length === 0 || hasUpgrade(state, selected);
    needs.replaceChildren(
      el('span', { className: 'muted' }, texts.needs),
      ...upgrade.requires.map((id) => {
        const met = hasUpgrade(state, id);
        const need = button(
          object.texts[id].name,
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
        [cross ? 'cross' : '', related ? 'related' : '', hasUpgrade(state, to) ? 'active' : ''].join(' ').trim(),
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
    onAutomation: preview.onAutomation,
    onCubeAutomation: preview.onCubeAutomation,
    dispose: () => {
      clearInterval(timer);
      preview.dispose?.();
    },
  };
}

function linePath([x1, y1]: Point, [x2, y2]: Point, cross: boolean): string {
  if (cross) {
    // Liegen beide auf einer Höhe, macht die Linie einen Bogen unter den Kacheln dazwischen.
    const middle = y1 === y2 ? y1 + rowHeight * 0.68 : (y1 + y2) / 2;
    return `M${x1} ${y1}C${x1} ${middle} ${x2} ${middle} ${x2} ${y2}`;
  }
  return x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
}
