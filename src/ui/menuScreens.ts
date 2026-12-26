import { findObject } from '../logic/objects';
import type { Settings } from '../logic/save';
import type { App, Screen } from './app';
import { button, el } from './dom';
import { createLogo } from './logo';

export function menuScreen(app: App): Screen {
  const { texts } = app;
  const start = button(texts.start, 'menu-item', () => app.show('objects'));
  const root = el(
    'div',
    { className: 'page menu' },
    el('h1', {}, createLogo()),
    el(
      'nav',
      {},
      start,
      button(texts.settings, 'menu-item', () => app.show('settings')),
      button(texts.quit, 'menu-item', () => {
        // Browser schließen nur Fenster, die ein Skript geöffnet hat. Sonst bleibt der Abschied stehen.
        app.show('goodbye');
        window.close();
      }),
    ),
    el('p', { className: 'version' }, texts.prototype),
  );
  return { root, focus: start };
}

export function objectScreen(app: App): Screen {
  const { texts } = app;
  const input = el('input', {
    id: 'object',
    type: 'text',
    autocomplete: 'off',
    spellcheck: false,
    enterKeyHint: 'go',
    maxLength: 40,
  });
  const message = el('p', { className: 'message', id: 'object-message', role: 'alert' });
  const form = el(
    'form',
    {},
    el('h1', {}, el('label', { htmlFor: 'object' }, texts.objectQuestion)),
    input,
    message,
  );
  input.setAttribute('aria-describedby', message.id);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input.value.trim();
    const object = findObject(name);
    if (object) {
      app.show(object);
    } else {
      message.textContent = name ? texts.objectUnknown(name) : texts.objectMissing;
    }
  });
  input.addEventListener('input', () => {
    message.textContent = '';
  });
  return { root: el('div', { className: 'page' }, backButton(app), form), focus: input };
}

export function settingsScreen(app: App): Screen {
  const { texts, settings } = app;
  const root = el(
    'div',
    { className: 'page' },
    backButton(app),
    el('h1', {}, texts.settings),
    choice(app, texts.language, 'language', settings.language, [
      ['de', 'Deutsch'],
      ['en', 'English'],
    ]),
    choice(app, texts.theme, 'theme', settings.theme, [
      ['light', texts.light],
      ['dark', texts.dark],
    ]),
  );
  return { root };
}

function choice<K extends keyof Settings>(
  app: App,
  title: string,
  name: K,
  selected: Settings[K],
  options: [Settings[K], string][],
): HTMLElement {
  const group = el('fieldset', { className: 'choice' }, el('legend', {}, title));
  for (const [value, label] of options) {
    const input = el('input', { type: 'radio', name, value, checked: value === selected });
    input.addEventListener('change', () => {
      app.changeSettings({ [name]: value });
      // Die Seite wurde in der neuen Sprache neu aufgebaut, der Fokus soll bleiben.
      document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.focus();
    });
    group.append(el('label', {}, input, el('span', {}, label)));
  }
  return group;
}

export function goodbyeScreen(app: App): Screen {
  const { texts } = app;
  const back = button(texts.backToMenu, 'action', () => app.show('menu'));
  const text = app.canSave ? texts.goodbyeText : texts.goodbyeTextUnsaved;
  return {
    root: el('div', { className: 'page' }, el('h1', {}, texts.goodbye), el('p', {}, text), back),
    focus: back,
  };
}

export function backButton(app: App): HTMLButtonElement {
  return button(app.texts.menu, 'back', () => app.show('menu'));
}
