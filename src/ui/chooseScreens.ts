import { findObject } from '../logic/objects';
import type { App, Screen } from './app';
import { cubePreview } from './cubePreview';
import { button, el, page } from './dom';
import { icon } from './icons';
import { keyboardPreview, type PreviewStyle } from './keyboardPreview';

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
    el('div', { className: 'search' }, icon('search'), input),
    message,
  );
  input.setAttribute('aria-describedby', message.id);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input.value.trim();
    const object = findObject(name);
    if (object) {
      app.object = object;
      app.show('styles');
    } else {
      message.textContent = name ? texts.objectUnknown(name) : texts.objectMissing;
    }
  });
  input.addEventListener('input', () => {
    message.textContent = '';
  });
  const root = page('pixels', '', form);
  root.append(button(texts.back, 'back', () => app.show('menu'), 'back'));
  return { root, focus: input };
}

export function styleScreen(app: App): Screen {
  const { texts } = app;
  const choose = button(texts.choose, 'button accent', () => app.show(app.object));
  const card = (style: PreviewStyle): HTMLElement => {
    const { name, text } = texts.styles[style];
    const available = style === 'pixel';
    return el(
      'li',
      { className: available ? 'style-card available' : 'style-card' },
      el('h2', {}, name),
      app.object === 'cube' ? cubePreview(style) : keyboardPreview(style),
      el('p', {}, text),
      available ? choose : el('span', { className: 'soon' }, icon('lock'), texts.planned),
    );
  };
  const root = page(
    'pixels',
    'wide',
    el('p', { className: 'chosen' }, texts[app.object]),
    el('h1', {}, texts.styleQuestion),
    el('ul', { className: 'styles' }, card('retro'), card('pixel'), card('model')),
  );
  root.append(button(texts.back, 'back', () => app.show('objects'), 'back'));
  return { root, focus: choose };
}
