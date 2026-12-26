import type { App } from './app';
import { button, el } from './dom';
import { pixelImage } from './pixelArt';

/** Kopfzeile im Spiel: zurück und Geldzähler. */
export function gameHeader(app: App, title: string, onBack: () => void) {
  const { texts, settings } = app;
  const money = el('strong', {});
  if (settings.unlimitedMoney) {
    money.setAttribute('aria-label', texts.unlimited);
  }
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
    ),
  );
  return {
    root,
    update(): void {
      const text = settings.unlimitedMoney ? '∞' : app.formatNumber(app.keyboard.money);
      if (money.textContent !== text) {
        money.textContent = text;
      }
    },
  };
}
