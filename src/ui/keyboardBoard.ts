import type { PressEvent } from '../logic/keyboard';
import { cooldownLeft } from '../logic/keyboard';
import type { App } from './app';
import { el } from './dom';
import {
  celebrationMs,
  drawBoard,
  eventMs,
  keyPitchX,
  keyPitchY,
  layoutKeys,
  type BoardLayout,
} from './keyboardPainter';

const maxScale = 9;
/** Zum Tippen soll eine Taste mindestens so viele CSS-Pixel breit sein. Notfalls wird gescrollt. */
const minKeySize = 32;

export interface KeyboardBoard {
  root: HTMLElement;
  /** Zeigt Anschläge an, zum Beispiel aufsteigende Zahlen. */
  show(events: readonly PressEvent[]): void;
  focusFirstKey(): void;
  dispose(): void;
}

/** Leinwand mit der ganzen Tastatur. Ohne `onPress` ist sie nur eine Vorschau. */
export function createKeyboardBoard(app: App, onPress?: (key: string) => void): KeyboardBoard {
  const canvas = el('canvas', { className: 'pixelated' });
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas wird nicht unterstützt');
  }
  const surface = el('div', { className: 'board-surface' }, canvas);
  const root = el('div', { className: 'board' }, surface);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = new Map<string, HTMLButtonElement>();

  let events: PressEvent[] = [];
  let layout: BoardLayout = layoutKeys(app.keyboard);
  let upgrades: unknown;

  function resize(): void {
    const ratio = window.devicePixelRatio || 1;
    const fit = Math.min(root.clientWidth / layout.width, root.clientHeight / layout.height, maxScale);
    // Ganze Bildschirmpixel je Spielpixel, sonst werden die Kanten ungleich.
    // Eine sehr kleine Vorschau darf davon abweichen, damit sie ganz ins Bild passt.
    let scale = fit * ratio >= 1.5 ? Math.floor(fit * ratio) / ratio : fit;
    if (scale > fit || (!onPress && scale < fit * 0.75)) {
      scale = fit;
    }
    if (onPress && scale * keyPitchX < minKeySize) {
      scale = Math.ceil((minKeySize / keyPitchX) * ratio) / ratio;
    }
    surface.style.width = `${layout.width * scale}px`;
    surface.style.height = `${layout.height * scale}px`;
    for (const key of layout.keys) {
      const button = buttons.get(key.id);
      if (button) {
        button.style.left = `${key.left * scale}px`;
        button.style.top = `${key.top * scale}px`;
        button.style.width = `${key.pixelWidth * scale}px`;
        button.style.height = `${(keyPitchY - 1) * scale}px`;
      }
    }
  }

  /** Nach einem Kauf: Größe und Tasten anpassen. */
  function rebuild(): void {
    upgrades = app.keyboard.upgrades;
    layout = layoutKeys(app.keyboard);
    canvas.width = layout.width;
    canvas.height = layout.height;
    if (onPress) {
      for (const { id, label } of layout.keys) {
        if (!buttons.has(id)) {
          const button = createKeyButton(id, app.texts.key(label.trim() || id), onPress);
          buttons.set(id, button);
          surface.append(button);
        }
      }
    }
    resize();
  }

  function draw(): void {
    if (app.keyboard.upgrades !== upgrades) {
      rebuild();
    }
    const now = app.now();
    events = events.filter(({ at }) => now - at < eventMs);
    const celebration = now - app.celebrationAt;
    if (context) {
      drawBoard(context, {
        state: app.keyboard,
        layout,
        now,
        events,
        celebration: celebration < celebrationMs ? celebration : undefined,
        reducedMotion: reducedMotion.matches,
      });
    }
    for (const [id, button] of buttons) {
      const disabled = String(cooldownLeft(app.keyboard, id, now) > 0);
      if (button.getAttribute('aria-disabled') !== disabled) {
        button.setAttribute('aria-disabled', disabled);
      }
    }
    frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(root);
  let frame = requestAnimationFrame(draw);
  rebuild();

  return {
    root,
    show: (added) => {
      events.push(...added);
    },
    focusFirstKey: () => buttons.get('E')?.focus({ preventScroll: true }),
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}

function createKeyButton(id: string, label: string, onPress: (key: string) => void): HTMLButtonElement {
  const button = el('button', { type: 'button', className: 'key' });
  button.dataset.key = id;
  button.setAttribute('aria-label', label);
  // Maus: sofort beim Drücken. Finger: beim Loslassen, damit Scrollen keine Taste auslöst und
  // mehrere Finger gleichzeitig gehen. Tastatur und Vorlesehilfen kommen als click ohne Zeiger.
  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0) {
      onPress(id);
    }
  });
  button.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse') {
      onPress(id);
    }
  });
  button.addEventListener('click', (event) => {
    if (event.detail === 0) {
      onPress(id);
    }
  });
  return button;
}
