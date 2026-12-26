import './style.css';
import { cubeAchievements, runCubeAutomation } from './logic/cube';
import { achievements, runAutomation } from './logic/keyboard';
import type { Progress } from './logic/save';
import type { App, Screen, ScreenId } from './ui/app';
import { cubeScreen } from './ui/cubeScreen';
import { objectScreen, styleScreen } from './ui/chooseScreens';
import { achievementScreen, settingsScreen, statisticsScreen } from './ui/infoScreens';
import { el } from './ui/dom';
import { keyboardScreen } from './ui/keyboardScreen';
import { goodbyeScreen, menuScreen } from './ui/menuScreens';
import { loadProgress, loadSettings, newProgress, saveProgress, saveSettings } from './ui/storage';
import { texts } from './ui/texts';
import { cubeTreeScreen, keyboardTreeScreen } from './ui/treeScreens';

const container = document.querySelector<HTMLElement>('#app');
if (!container) {
  throw new Error('Element #app fehlt in index.html');
}

const screens: Record<ScreenId, (app: App) => Screen> = {
  menu: menuScreen,
  objects: objectScreen,
  styles: styleScreen,
  keyboard: keyboardScreen,
  skilltree: keyboardTreeScreen,
  cube: cubeScreen,
  cubetree: cubeTreeScreen,
  achievements: achievementScreen,
  statistics: statisticsScreen,
  settings: settingsScreen,
  goodbye: goodbyeScreen,
};

const now = (): number => performance.timeOrigin + performance.now();

let settings = loadSettings();
const loaded = loadProgress(now());
let { progress } = loaded;
let canSave = true;
let current: Screen | undefined;
let currentId: ScreenId = 'menu';
let settingsFrom: ScreenId = 'menu';

const app: App = {
  get texts() {
    return texts[settings.language];
  },
  get settings() {
    return settings;
  },
  get keyboard() {
    return progress.keyboard;
  },
  get cube() {
    return progress.cube;
  },
  object: 'keyboard',
  get canSave() {
    return canSave;
  },
  now,
  formatNumber: (value, decimals = 0) =>
    value.toLocaleString(settings.language, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }),
  formatMoney: (value) =>
    // Abrunden, damit nie mehr angezeigt wird, als da ist
    value < 1000 && !Number.isInteger(value)
      ? app.formatNumber(value, 1)
      : app.formatNumber(Math.floor(value)),
  show(id) {
    current?.dispose?.();
    currentId = id;
    current = screens[id](app);
    container.replaceChildren(current.root);
    current.focus?.focus();
    current.onOpen?.();
  },
  get settingsFrom() {
    return settingsFrom;
  },
  openSettings() {
    settingsFrom = currentId;
    app.show('settings');
  },
  saveNow() {
    canSave = saveProgress(progress) && saveSettings(settings);
    showToast(canSave ? app.texts.saved : app.texts.saveFailed);
  },
  changeSettings(change) {
    settings = { ...settings, ...change };
    canSave = saveSettings(settings);
    applySettings();
    app.show(currentId);
  },
  setKeyboard(keyboard) {
    setProgress({ ...progress, keyboard });
  },
  setCube(cube) {
    setProgress({ ...progress, cube });
  },
  resetProgress() {
    progress = newProgress(now());
    canSave = saveProgress(progress);
    app.changeSettings({ unlimitedMoney: false });
  },
  celebrationAt: -Infinity,
};

const allAchievements = ({ keyboard, cube }: Progress) => [...achievements(keyboard), ...cubeAchievements(cube)];

/** Übernimmt und speichert einen neuen Stand und meldet neue Errungenschaften. */
function setProgress(next: Progress): void {
  const before = allAchievements(progress);
  progress = next;
  canSave = saveProgress(progress);
  const reached = allAchievements(progress).filter(({ done }, index) => done && !before[index]?.done);
  if (reached.length > 0) {
    const names = reached.map(({ id }) => app.texts.achievementNames[id].name).join(', ');
    showToast(`${app.texts.achievementDone}: ${names}`);
  }
}

function applySettings(): void {
  document.documentElement.lang = settings.language;
  document.documentElement.dataset.theme = settings.theme;
}

const toast = el('div', { className: 'toast', role: 'status' });
document.body.append(toast);
let toastTimer = 0;

function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 4000);
}

/** Die Automatik läuft weiter, egal welcher Bildschirm offen ist. */
function tick(): void {
  const time = now();
  const keyboard = runAutomation(progress.keyboard, time);
  const cube = runCubeAutomation(progress.cube, time);
  const next = { keyboard: keyboard.state, cube: cube.state };
  if (keyboard.events.length + cube.events.length > 0) {
    setProgress(next);
  } else {
    progress = next;
  }
  if (keyboard.events.length > 0) {
    current?.onAutomation?.(keyboard.events);
  }
  if (cube.events.length > 0) {
    current?.onCubeAutomation?.(cube.events);
  }
}

applySettings();
if (loaded.restarted) {
  app.resetProgress();
  showToast(app.texts.newSave);
}
app.show('menu');
window.setInterval(tick, 100);
