import type { App, Screen } from './app';
import { confirmDialog } from './confirmDialog';
import { button, el, page } from './dom';
import { createLogo } from './logo';

export function menuScreen(app: App): Screen {
  const { texts, settings } = app;
  const start = button(texts.start, 'button primary start', () => app.show('objects'), 'play');
  const dialog = confirmDialog(app, texts.quitQuestion, texts.quitText, () => {
    // Browser schließen nur Fenster, die ein Skript geöffnet hat. Sonst bleibt der Abschied stehen.
    app.show('goodbye');
    window.close();
  });
  const language = button(
    settings.language.toUpperCase(),
    'language',
    () => app.changeSettings({ language: settings.language === 'de' ? 'en' : 'de' }),
    'globe',
  );
  language.setAttribute('aria-label', `${texts.language}: ${settings.language === 'de' ? 'Deutsch' : 'English'}`);
  const root = page(
    'menu',
    'menu',
    el('h1', {}, createLogo()),
    el(
      'nav',
      {},
      start,
      button(texts.achievements, 'button', () => app.show('achievements'), 'trophy'),
      button(texts.statistics, 'button', () => app.show('statistics'), 'bars'),
      button(texts.settings, 'button', () => app.show('settings'), 'gear'),
      button(texts.quit, 'button', () => dialog.showModal(), 'exit'),
    ),
    el('p', { className: 'version' }, texts.prototype),
  );
  root.append(language, dialog);
  return { root, focus: start };
}

export function goodbyeScreen(app: App): Screen {
  const { texts } = app;
  const back = button(texts.backToMenu, 'button primary', () => app.show('menu'));
  const text = app.canSave ? texts.goodbyeText : texts.goodbyeTextUnsaved;
  return {
    root: page('menu', '', el('h1', {}, texts.goodbye), el('p', {}, text), back),
    focus: back,
  };
}
