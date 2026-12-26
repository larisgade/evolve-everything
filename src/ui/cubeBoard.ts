import {
  autoTurnMs,
  cubeSize,
  hasCubeUpgrade,
  solvingTurn,
  turnAround,
  turnCooldownLeft,
  turnCooldownMs,
  type CubeEvent,
} from '../logic/cube';
import { cubeConfig } from '../data/cube';
import {
  secondAxis,
  thirdAxis,
  turnStickers,
  type Axis,
  type Stickers,
  type Turn,
} from '../logic/cubeStickers';
import type { App } from './app';
import {
  axisOnScreen,
  createCubePainter,
  cubeImageSize,
  edgeLength,
  hitCube,
  labelMs,
  startYaw,
  type CubeHit,
  type CubeLabel,
} from './cubePainter';
import { el } from './dom';
import { celebrationMs } from './pixelEffects';

export interface CubeBoard {
  root: HTMLElement;
  /** Spielt Drehungen, Lösen und Mischen der Reihe nach ab. */
  show(events: readonly CubeEvent[]): void;
  /** Dreht die Ansicht ein Stück weiter, damit man auch die Rückseite sieht. */
  lookAround(): void;
  focus(): void;
  dispose(): void;
}

/** Ein Schritt der Animation. Ohne `turn` ist es eine Pause. */
interface Step {
  turn?: Turn;
  /** So weit hat der Spieler die Ebene schon gezogen, von 0 bis 1. */
  from?: number;
  ms: number;
  /** Wird beim Beginn des Schritts angezeigt. */
  label?: Omit<CubeLabel, 'at'>;
}

const maxScale = 6;
export interface CubeActions {
  /** Der Spieler hat eine Ebene in eine Richtung gewischt. */
  onTurn(turn: Turn): void;
  /** Der Spieler hat den Würfel nur angetippt. */
  onTap(): void;
}

/** Eine Ebene, die der Spieler gerade festhält. */
interface Grip {
  x: number;
  y: number;
  hit: CubeHit;
  since: number;
  /** Steht fest, sobald die Wischrichtung klar ist. */
  drag?: {
    along: Axis;
    turnAxis: Axis;
    /** Vorzeichen: positive Bewegung entlang der Achse dreht so herum. */
    forward: number;
    /** Wie weit gezogen wurde, von -1 bis 1 (eine Vierteldrehung). */
    amount: number;
  };
}

/** Ab so vielen CSS-Pixeln zählt eine Bewegung als Wischen, darunter als Antippen. */
const dragDistance = 9;
/** Ein kurzer Wisch dreht immer, ein langsames Ziehen erst ab diesem Anteil einer Vierteldrehung. */
const swipeMs = 350;
const turnThreshold = 0.2;
/** So weit gibt eine klemmende Ebene nach. */
const jammedAmount = 0.07;
/** Mehr Rückstand holt die Anzeige nicht auf, sondern springt zum aktuellen Stand. */
const maxBacklogMs = 6000;

/** Leinwand mit dem Würfel. Ohne `actions` ist sie nur eine Vorschau. */
export function createCubeBoard(app: App, actions?: CubeActions): CubeBoard {
  const canvas = el('canvas', { className: 'pixelated' });
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas wird nicht unterstützt');
  }
  const surface = el('div', { className: 'board-surface' }, canvas);
  const root = el('div', { className: 'board' }, surface);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const paint = createCubePainter();

  let size = cubeSize(app.cube);
  let shown: Stickers = app.cube.stickers;
  let steps: Step[] = [];
  let stepStart = 0;
  let labels: CubeLabel[] = [];
  let solvedAt = -Infinity;
  let yaw = startYaw;
  let targetYaw = startYaw;
  let scale = 1;
  let grip: Grip | undefined;
  /** Losgelassene Ebene, die zurückfedert. */
  let released: { turn: Turn; amount: number; at: number } | undefined;
  /** Eingabe, die wartet, bis der Würfel nicht mehr klemmt. Es zählt immer nur die letzte. */
  let waiting: { turn: Turn | undefined } | undefined;
  /** Von hier aus läuft die nächste Drehung des Spielers weiter. */
  let carried = 0;

  const button = actions ? createButton(actions) : undefined;
  if (button) {
    surface.append(button);
  }

  /** Solange der Lösungsweg gekauft ist und nichts läuft: der nächste richtige Zug. */
  function hint(): Turn | undefined {
    return hasCubeUpgrade(app.cube, 'hint') ? solvingTurn(app.cube) : undefined;
  }

  /** Legt fest, welche Ebene sich bewegt: die Richtung, die dem Wisch am nächsten kommt. */
  function startDrag({ hit: { axis, side } }: Grip, x: number, y: number): Grip['drag'] {
    const candidates = ([secondAxis(axis), thirdAxis(axis)] as const).map((along) => {
      const [dx, dy] = axisOnScreen(along, yaw);
      return { along, match: Math.abs(x * dx + y * dy) / Math.hypot(dx, dy) };
    });
    const [first, second] = candidates as [(typeof candidates)[0], (typeof candidates)[0]];
    const { along } = first.match > second.match ? first : second;
    const turnAxis = (3 - axis - along) as Axis;
    return { along, turnAxis, forward: (secondAxis(turnAxis) === axis ? 1 : -1) * side, amount: 0 };
  }

  /** Wie weit die Ebene dem Zeiger gefolgt ist. Eine Bewegung über zwei Drittel der Seite dreht sie ganz. */
  function dragAmount(along: Axis, x: number, y: number): number {
    const [dx, dy] = axisOnScreen(along, yaw);
    const amount = (x * dx + y * dy) / (dx * dx + dy * dy) / (edgeLength(size) * 0.66);
    return Math.max(-1, Math.min(1, amount));
  }

  /** Der Zug zur festgehaltenen Ebene und wie weit er gerade ist. */
  function heldTurn({ hit, drag }: Grip): { turn: Turn; progress: number } | undefined {
    if (!drag) {
      return undefined;
    }
    const quarters = drag.forward * drag.amount > 0 ? 1 : 3;
    const layer = hit.cell[drag.turnAxis];
    const next = hint();
    // Auf der angezeigten Ebene genau diese nehmen, bei großen Würfeln träfe man sonst knapp daneben.
    const turn =
      next?.axis === drag.turnAxis && layer >= next.from && layer <= next.to
        ? { ...next, quarters: quarters as Turn['quarters'] }
        : turnAround(size, drag.turnAxis, layer, quarters);
    const jammed = turnCooldownLeft(app.cube, app.now()) > 0;
    const amount = Math.abs(drag.amount);
    return { turn, progress: jammed ? Math.min(jammedAmount, amount) : amount };
  }

  function springBack({ turn, amount, at }: NonNullable<typeof released>, now: number) {
    const progress = amount * (1 - (now - at) / 180);
    if (progress <= 0) {
      released = undefined;
      return undefined;
    }
    return { turn, progress };
  }

  function send({ onTurn, onTap }: CubeActions, turn: Turn | undefined): void {
    if (turn) {
      onTurn(turn);
    } else {
      onTap();
    }
  }

  /** Dreht sofort oder merkt sich die Eingabe, solange der Würfel klemmt. */
  function request(to: CubeActions, turn: Turn | undefined): void {
    if (turnCooldownLeft(app.cube, app.now()) > 0) {
      waiting = { turn };
    } else {
      waiting = undefined;
      send(to, turn);
    }
  }

  function letGo(to: CubeActions, held: Grip): void {
    const { drag, since } = held;
    const turning = heldTurn(held);
    grip = undefined;
    stepStart = app.now();
    if (!drag || !turning) {
      request(to, undefined);
      return;
    }
    released = { turn: turning.turn, amount: turning.progress, at: app.now() };
    if (Math.abs(drag.amount) > turnThreshold || app.now() - since < swipeMs) {
      carried = turnCooldownLeft(app.cube, app.now()) > 0 ? 0 : turning.progress;
      request(to, turning.turn);
    }
  }

  function createButton(to: CubeActions): HTMLButtonElement {
    const element = el('button', { type: 'button', className: 'cube' });
    element.setAttribute('aria-label', app.texts.turnCube);
    const position = (event: PointerEvent): [number, number] => {
      const box = surface.getBoundingClientRect();
      return [(event.clientX - box.left) / scale, (event.clientY - box.top) / scale];
    };
    element.addEventListener('pointerdown', (event) => {
      const [x, y] = position(event);
      const hit = event.button === 0 && !grip ? hitCube(size, yaw, x, y) : undefined;
      if (hit) {
        element.setPointerCapture(event.pointerId);
        grip = { x, y, hit, since: app.now() };
      }
    });
    element.addEventListener('pointermove', (event) => {
      const [x, y] = position(event);
      if (!grip) {
        element.classList.toggle('grabbable', hitCube(size, yaw, x, y) !== undefined);
        return;
      }
      const dx = x - grip.x;
      const dy = y - grip.y;
      if (!grip.drag && Math.hypot(dx, dy) * scale > dragDistance) {
        grip.drag = startDrag(grip, dx, dy);
        waiting = undefined;
        steps.forEach(finish);
        steps = [];
      }
      if (grip.drag) {
        grip.drag.amount = dragAmount(grip.drag.along, dx, dy);
      }
    });
    element.addEventListener('pointerup', () => {
      if (grip) {
        letGo(to, grip);
      }
    });
    element.addEventListener('pointercancel', () => {
      grip = undefined;
    });
    element.addEventListener('click', (event) => {
      // Enter, Leertaste und Vorlesehilfen kommen ohne Zeiger. Sie folgen dem Lösungsweg, wenn es ihn gibt.
      if (event.detail === 0) {
        request(to, hint());
      }
    });
    return element;
  }

  function resize(): void {
    const extent = cubeImageSize(size);
    if (canvas.width !== extent) {
      canvas.width = extent;
      canvas.height = extent;
    }
    const ratio = window.devicePixelRatio || 1;
    const fit = Math.min(root.clientWidth / extent, root.clientHeight / extent, maxScale);
    // Ganze Bildschirmpixel je Spielpixel sehen am saubersten aus, solange nicht zu viel Platz verloren geht.
    const whole = Math.floor(fit * ratio) / ratio;
    scale = whole >= fit * 0.8 ? whole : fit;
    surface.style.width = `${extent * scale}px`;
    surface.style.height = `${extent * scale}px`;
  }

  function finish(step: Step | undefined): void {
    if (step?.turn) {
      shown = turnStickers(shown, size, step.turn);
    }
  }

  function add(...added: Step[]): void {
    if (steps.length === 0) {
      stepStart = app.now();
      begin(added[0]);
    }
    steps.push(...added);
  }

  function begin(step: Step | undefined): void {
    if (step?.label) {
      labels.push({ ...step.label, at: app.now() });
      if (step.label.kind === 'solved') {
        solvedAt = app.now();
      }
    }
  }

  function show(events: readonly CubeEvent[]): void {
    if (cubeSize(app.cube) !== size) {
      return;
    }
    const quick = reducedMotion.matches ? 0 : 1;
    for (const event of events) {
      if (event.kind === 'turn') {
        const { turn, reward, auto, special } = event;
        if (!auto && steps.length > 0) {
          // Der Spieler ist schneller als die Anzeige: Rest überspringen
          steps.forEach(finish);
          steps = [];
        }
        const interval = auto ? (autoTurnMs(app.cube) ?? 1000) * 0.7 : turnCooldownMs(app.cube);
        const slowest = hasCubeUpgrade(app.cube, 'oil') ? 420 : 950;
        const from = auto ? 0 : carried;
        if (!auto) {
          carried = 0;
          released = undefined;
        }
        add({ turn, from, ms: Math.min(interval, slowest) * (1 - from * 0.7) * quick, label: { reward, kind: auto ? 'auto' : 'click', special } });
      } else if (event.kind === 'solver') {
        const ms = (cubeConfig.solverShowMs / Math.max(1, event.turns.length)) * quick;
        // Bei sehr langen Lösungswegen sieht man nur noch einen Wirbel.
        add(...event.turns.map((turn) => ({ turn, ms: Math.min(ms, 320) })));
      } else if (event.kind === 'solved') {
        add({ ms: 950, label: { reward: event.reward, kind: 'solved', special: true } });
      } else {
        add(...event.turns.map((turn) => ({ turn, ms: Math.min(120, 620 / event.turns.length) * quick })));
      }
    }
  }

  /** Rückt die Animation vor und liefert die laufende Drehung. */
  function advance(now: number): { turn: Turn; progress: number } | undefined {
    if (cubeSize(app.cube) !== size) {
      size = cubeSize(app.cube);
      steps = [];
      grip = undefined;
      released = undefined;
      waiting = undefined;
      resize();
    }
    if (grip?.drag) {
      // Solange der Spieler eine Ebene festhält, wartet alles andere.
      stepStart = now;
      return heldTurn(grip);
    }
    if (now - stepStart > maxBacklogMs || steps.reduce((sum, { ms }) => sum + ms, 0) > maxBacklogMs) {
      steps = [];
    }
    let current = steps[0];
    while (current && now - stepStart >= current.ms) {
      finish(current);
      stepStart += current.ms;
      steps.shift();
      current = steps[0];
      begin(current);
    }
    if (!current) {
      shown = app.cube.stickers;
      return released && springBack(released, now);
    }
    const start = current.from ?? 0;
    return current.turn && { turn: current.turn, progress: start + (1 - start) * ease((now - stepStart) / current.ms) };
  }

  function ease(progress: number): number {
    if (hasCubeUpgrade(app.cube, 'oil')) {
      return hasCubeUpgrade(app.cube, 'magnets')
        ? Math.min(1, progress * 1.15) ** 2 * (3 - 2 * Math.min(1, progress * 1.15))
        : progress * progress * (3 - 2 * progress);
    }
    // Der alte Würfel hakt: Er ruckt in Stufen voran und rutscht dabei leicht zurück.
    const stage = progress * 5;
    const inside = stage - Math.floor(stage);
    return Math.min(1, (Math.floor(stage) + Math.min(1, inside * 2.2) - 0.16 * Math.sin(inside * Math.PI)) / 5);
  }

  function draw(): void {
    const now = app.now();
    if (actions && waiting && !grip && turnCooldownLeft(app.cube, now) === 0) {
      const { turn } = waiting;
      waiting = undefined;
      send(actions, turn);
    }
    const turning = advance(now);
    labels = labels.filter(({ at }) => now - at < labelMs).slice(-4);
    if (reducedMotion.matches) {
      yaw = targetYaw;
    } else {
      yaw += (targetYaw - yaw) * 0.16;
      if (Math.abs(targetYaw - yaw) < 0.002) {
        yaw = targetYaw;
      }
    }
    const celebration = now - app.celebrationAt;
    if (context) {
      const celebrating = celebration < celebrationMs;
      paint(context, {
        state: app.cube,
        stickers: shown,
        turning,
        hint: actions && steps.length === 0 ? hint() : undefined,
        waiting: waiting?.turn,
        yaw: celebrating && !reducedMotion.matches ? yaw + (celebration / celebrationMs) * Math.PI * 4 : yaw,
        now,
        labels,
        sinceSolved: now - solvedAt,
        celebration: celebrating ? celebration : undefined,
        reducedMotion: reducedMotion.matches,
        decimalSeparator: app.settings.language === 'de' ? ',' : '.',
      });
    }
    frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  let frame = requestAnimationFrame(draw);

  return {
    root,
    show,
    lookAround: () => {
      targetYaw += Math.PI / 2;
    },
    focus: () => button?.focus({ preventScroll: true }),
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
