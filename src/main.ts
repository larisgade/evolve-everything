import './style.css';
import { achievements, createKeyboard, runAutomation } from './logic/keyboard';
import type { App, Screen, ScreenId } from './ui/app';
import { objectScreen, styleScreen } from './ui/chooseScreens';
import { achievementScreen, settingsScreen, statisticsScreen } from './ui/infoScreens';
import { el } from './ui/dom';
import { keyboardScreen } from './ui/keyboardScreen';
import { goodbyeScreen, menuScreen } from './ui/menuScreens';
import { skillTreeScreen } from './ui/skillTreeScreen';
import { loadKeyboard, loadSettings, saveKeyboard, saveSettings } from './ui/storage';
import { texts } from './ui/texts';

const container = document.querySelector<HTMLElement>('#app');
if (!container) {
  throw new Error('Element #app fehlt in index.html');
}

const screens: Record<ScreenId, (app: App) => Screen> = {
  menu: menuScreen,
  objects: objectScreen,
  styles: styleScreen,
  keyboard: keyboardScreen,
  skilltree: skillTreeScreen,
  achievements: achievementScreen,
  statistics: statisticsScreen,
  settings: settingsScreen,
  goodbye: goodbyeScreen,
};

const now = (): number => performance.timeOrigin + performance.now();

let settings = loadSettings();
const loaded = loadKeyboard(now());
let { keyboard } = loaded;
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
    return keyboard;
  },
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
    canSave = saveKeyboard(keyboard) && saveSettings(settings);
    showToast(canSave ? app.texts.saved : app.texts.saveFailed);
  },
  changeSettings(change) {
    settings = { ...settings, ...change };
    canSave = saveSettings(settings);
    applySettings();
    app.show(currentId);
  },
  setKeyboard(state) {
    const before = achievements(keyboard);
    keyboard = state;
    canSave = saveKeyboard(state);
    const reached = achievements(state).filter(({ done }, index) => done && !before[index]?.done);
    if (reached.length > 0) {
      const names = reached.map(({ id }) => app.texts.achievementNames[id].name).join(', ');
      showToast(`${app.texts.achievementDone}: ${names}`);
    }
  },
  resetProgress() {
    keyboard = createKeyboard(Math.floor(now()));
    canSave = saveKeyboard(keyboard);
    app.changeSettings({ unlimitedMoney: false });
  },
  celebrationAt: -Infinity,
};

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
  const { state, events } = runAutomation(keyboard, now());
  if (events.length > 0) {
    app.setKeyboard(state);
    current?.onAutomation?.(events);
  } else {
    keyboard = state;
  }
}

applySettings();
if (loaded.restarted) {
  app.resetProgress();
  showToast(app.texts.newSave);
}
app.show('menu');
window.setInterval(tick, 100);
