import type { App } from './app';
import { button, el } from './dom';
import { pixelImage } from './pixelArt';

/** Kopfzeile im Spiel: zurück, Geldzähler und Einstellungen. */
export function gameHeader(app: App, title: string, onBack: () => void, getMoney: () => number) {
  const { texts, settings } = app;
  const money = el('strong', {});
  if (settings.unlimitedMoney) {
    money.setAttribute('aria-label', texts.unlimited);
  }
  const openSettings = button(texts.settings, 'icon-button', () => app.openSettings(), 'gear');
  openSettings.title = texts.settings;
  const root = el(
    'header',
    {},
    button(title, 'back', onBack, 'back'),
    el(
      'p',
      { className: 'money' },
      pixelImage('coin'),
      el('span', { className: 'visually-hidden' }, `${texts.money}: `),
      money,
      openSettings,
    ),
  );
  return {
    root,
    update(): void {
      const text = settings.unlimitedMoney ? '∞' : app.formatMoney(getMoney());
      if (money.textContent !== text) {
        money.textContent = text;
      }
    },
  };
}
