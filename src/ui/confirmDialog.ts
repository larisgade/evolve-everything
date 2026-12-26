import type { App } from './app';
import { button, el } from './dom';
import { icon } from './icons';

/** Rückfrage mit Ja und Nein. Zum Öffnen `showModal()` aufrufen. */
export function confirmDialog(app: App, question: string, text: string, onYes: () => void): HTMLDialogElement {
  const { texts } = app;
  const dialog = el(
    'dialog',
    {},
    icon('warning'),
    el('h2', { id: 'dialog-question' }, question),
    el('p', {}, text),
    el(
      'div',
      { className: 'dialog-buttons' },
      button(texts.yes, 'button primary', () => {
        dialog.close();
        onYes();
      }),
      button(texts.no, 'button', () => dialog.close()),
    ),
  );
  dialog.setAttribute('aria-labelledby', 'dialog-question');
  return dialog;
}
