import './style.css';
import type { App, Screen, ScreenId } from './ui/app';
import { objectScreen, styleScreen } from './ui/chooseScreens';
import { achievementScreen, settingsScreen, statisticsScreen } from './ui/infoScreens';
import { keyboardScreen } from './ui/keyboardScreen';
import { goodbyeScreen, menuScreen } from './ui/menuScreens';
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
  achievements: achievementScreen,
  statistics: statisticsScreen,
  settings: settingsScreen,
  goodbye: goodbyeScreen,
};

const now = (): number => performance.timeOrigin + performance.now();

let settings = loadSettings();
let keyboard = loadKeyboard(now());
let canSave = true;
let current: Screen | undefined;
let currentId: ScreenId = 'menu';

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
  show(id) {
    current?.dispose?.();
    currentId = id;
    current = screens[id](app);
    container.replaceChildren(current.root);
    current.focus?.focus();
  },
  changeSettings(change) {
    settings = { ...settings, ...change };
    canSave = saveSettings(settings);
    applySettings();
    app.show(currentId);
  },
  setKeyboard(state) {
    keyboard = state;
    canSave = saveKeyboard(state);
  },
};

function applySettings(): void {
  document.documentElement.lang = settings.language;
  document.documentElement.dataset.theme = settings.theme;
}

applySettings();
app.show('menu');
