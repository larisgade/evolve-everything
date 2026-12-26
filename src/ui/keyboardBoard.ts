import type { PressEvent } from '../logic/keyboard';
import { cooldownLeft, isConnected } from '../logic/keyboard';
import type { App } from './app';
import { el } from './dom';
import {
  drawBoard,
  eventMs,
  keyPitchX,
  keyPitchY,
  layoutKeys,
  loosePlugPosition,
  plugHeight,
  plugWidth,
  socketPosition,
  type BoardLayout,
  type PlugPosition,
} from './keyboardPainter';
import { celebrationMs } from './pixelEffects';

const maxScale = 9;
/** Zum Tippen soll eine Taste mindestens so viele CSS-Pixel breit sein. Notfalls wird gescrollt. */
const minKeySize = 32;

export interface KeyboardBoard {
  root: HTMLElement;
  /** Zeigt Anschläge an, zum Beispiel aufsteigende Zahlen. */
  show(events: readonly PressEvent[]): void;
  focusFirstKey(): void;
  /** Lässt den losen Stecker hüpfen, um auf ihn aufmerksam zu machen. */
  nudgePlug(): void;
  dispose(): void;
}

export interface BoardActions {
  onPress(key: string): void;
  onPlugIn(): void;
}

/** So nah (in Spielpixeln) rastet der Stecker beim Ziehen und beim Loslassen ein. */
const snapWhileDragging = 8;
const snapOnRelease = 20;
const nudgeMs = 600;

/** Leinwand mit der ganzen Tastatur. Ohne `actions` ist sie nur eine Vorschau. */
export function createKeyboardBoard(app: App, actions?: BoardActions): KeyboardBoard {
  const onPress = actions?.onPress;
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
  let scale = 1;
  let plug = loosePlugPosition(layout);
  /** Abstand zwischen Zeiger und Stecker beim Ziehen. */
  let grip: PlugPosition | undefined;
  let nudgedAt = -Infinity;
  let pluggedAt = -Infinity;
  const plugButton = actions && !isConnected(app.keyboard) ? createPlugButton(actions) : undefined;
  if (plugButton) {
    surface.append(plugButton);
  }

  function createPlugButton({ onPlugIn }: BoardActions): HTMLButtonElement {
    const button = el('button', { type: 'button', className: 'plug' });
    button.setAttribute('aria-label', app.texts.plug);
    const connect = (): void => {
      if (!isConnected(app.keyboard)) {
        grip = undefined;
        pluggedAt = app.now();
        button.remove();
        onPlugIn();
      }
    };
    const pointerPosition = (event: PointerEvent): PlugPosition => {
      const box = surface.getBoundingClientRect();
      return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
    };
    const distance = (): number => {
      const socket = socketPosition(layout);
      return Math.hypot(plug.x - socket.x, plug.y - socket.y);
    };
    const release = (): void => {
      if (grip) {
        grip = undefined;
        button.classList.remove('held');
        if (distance() < snapOnRelease) {
          connect();
        }
      }
    };
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) {
        return;
      }
      button.setPointerCapture(event.pointerId);
      const position = pointerPosition(event);
      grip = { x: position.x - plug.x, y: position.y - plug.y };
      button.classList.add('held');
    });
    button.addEventListener('pointermove', (event) => {
      if (!grip) {
        return;
      }
      const position = pointerPosition(event);
      plug = {
        x: Math.min(layout.width - 6, Math.max(6, position.x - grip.x)),
        y: Math.min(layout.height - plugHeight, Math.max(4, position.y - grip.y)),
      };
      if (distance() < snapWhileDragging) {
        connect();
      }
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('click', (event) => {
      // Enter, Leertaste und Vorlesehilfen stecken direkt ein. Ein bloßer Mausklick zeigt nur, was zu tun ist.
      if (event.detail === 0) {
        connect();
      } else {
        nudgedAt = app.now();
      }
    });
    return button;
  }

  /** Losgelassen gleitet der Stecker zurück an seinen Platz. */
  function visiblePlug(now: number): PlugPosition {
    if (!grip) {
      const home = loosePlugPosition(layout);
      plug = { x: plug.x + (home.x - plug.x) * 0.2, y: plug.y + (home.y - plug.y) * 0.2 };
    }
    const nudge = (now - nudgedAt) / nudgeMs;
    const hop = nudge < 1 ? Math.abs(Math.sin(nudge * Math.PI * 3)) * 4 * (1 - nudge) : 0;
    return { x: Math.round(plug.x), y: Math.round(plug.y - hop) };
  }

  function resize(): void {
    const ratio = window.devicePixelRatio || 1;
    const fit = Math.min(root.clientWidth / layout.width, root.clientHeight / layout.height, maxScale);
    // Ganze Bildschirmpixel je Spielpixel, sonst werden die Kanten ungleich.
    // Eine sehr kleine Vorschau darf davon abweichen, damit sie ganz ins Bild passt.
    scale = fit * ratio >= 1.5 ? Math.floor(fit * ratio) / ratio : fit;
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
    const plugAt = visiblePlug(now);
    if (plugButton?.isConnected) {
      plugButton.style.left = `${(plugAt.x - plugWidth / 2) * scale}px`;
      plugButton.style.top = `${plugAt.y * scale}px`;
      plugButton.style.width = `${plugWidth * scale}px`;
      plugButton.style.height = `${plugHeight * scale}px`;
    }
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
        decimalSeparator: app.settings.language === 'de' ? ',' : '.',
        plug: plugAt,
        held: grip !== undefined,
        sincePlugged: now - pluggedAt,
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
    nudgePlug: () => {
      nudgedAt = app.now();
    },
    focusFirstKey: () => (plugButton?.isConnected ? plugButton : buttons.get('E'))?.focus({ preventScroll: true }),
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
