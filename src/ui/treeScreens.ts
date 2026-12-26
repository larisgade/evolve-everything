import { cubeBranches, cubeConfig, cubeUpgrades } from '../data/cube';
import { branches, keyboardConfig, keyboardUpgrades } from '../data/keyboard';
import { cubeShop } from '../logic/cube';
import { keyboardShop } from '../logic/keyboard';
import type { App, Screen } from './app';
import { createCubeBoard } from './cubeBoard';
import { createKeyboardBoard } from './keyboardBoard';
import { skillTreeScreen } from './skillTreeScreen';

export function keyboardTreeScreen(app: App): Screen {
  const { texts } = app;
  const board = createKeyboardBoard(app);
  return skillTreeScreen(app, {
    title: texts.keyboard,
    screen: 'keyboard',
    startIcon: 'key',
    branches: branches.map((id) => ({ id, name: texts.branches[id] })),
    upgrades: keyboardUpgrades,
    texts: texts.upgrades,
    shop: keyboardShop,
    rewardBonus: texts.rewardBonus(app.formatNumber(keyboardConfig.rewardPerLevel)),
    finale: 'ultimate',
    getState: () => app.keyboard,
    setState: (state) => app.setKeyboard(state),
    preview: { root: board.root, dispose: board.dispose, onAutomation: board.show },
  });
}

export function cubeTreeScreen(app: App): Screen {
  const { texts } = app;
  const board = createCubeBoard(app);
  return skillTreeScreen(app, {
    title: texts.cube,
    screen: 'cube',
    startIcon: 'cube',
    branches: cubeBranches.map((id) => ({ id, name: texts.cubeBranches[id] })),
    upgrades: cubeUpgrades,
    texts: texts.cubeUpgrades,
    shop: cubeShop,
    rewardBonus: texts.turnRewardBonus(app.formatNumber(cubeConfig.rewardPerLevel)),
    finale: 'ultimate',
    getState: () => app.cube,
    setState: (state) => app.setCube(state),
    preview: { root: board.root, dispose: board.dispose, onCubeAutomation: board.show },
  });
}
