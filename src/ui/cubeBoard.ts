import {
  autoTurnMs,
  cubeSize,
  hasCubeUpgrade,
  solvingTurn,
  turnAround,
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
  ms: number;
  /** Wird beim Beginn des Schritts angezeigt. */
  label?: Omit<CubeLabel, 'at'>;
}

const maxScale = 6;
/** Ab so vielen Spielpixeln zählt eine Bewegung als Ziehen. */
const dragDistance = 7;
/** Mehr Rückstand holt die Anzeige nicht auf, sondern springt zum aktuellen Stand. */
const maxBacklogMs = 6000;

/** Leinwand mit dem Würfel. Ohne `onTurn` ist sie nur eine Vorschau. */
export function createCubeBoard(app: App, onTurn?: (turn: Turn) => void): CubeBoard {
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
  let hover: Turn | undefined;
  let grip: { x: number; y: number; hit: CubeHit } | undefined;

  const button = onTurn ? createButton(onTurn) : undefined;
  if (button) {
    surface.append(button);
  }

  /** Solange der Lösungsweg gekauft ist und nichts läuft: der nächste richtige Zug. */
  function hint(): Turn | undefined {
    return hasCubeUpgrade(app.cube, 'hint') ? solvingTurn(app.cube) : undefined;
  }

  /** Ein Klick ohne Ziehen dreht die Ebene, die angezeigt wird, sonst die waagerechte. */
  function clickedTurn({ axis, cell }: CubeHit): Turn {
    const next = hint();
    if (next && cell[next.axis] >= next.from && cell[next.axis] <= next.to) {
      return next;
    }
    const turnAxis: Axis = axis === 1 ? 0 : 1;
    return turnAround(size, turnAxis, cell[turnAxis], 1);
  }

  /** Beim Ziehen folgt die Ebene der Richtung des Zeigers. */
  function draggedTurn({ axis, side, cell }: CubeHit, x: number, y: number): Turn {
    const candidates = ([secondAxis(axis), thirdAxis(axis)] as const).map((along) => {
      const [dx, dy] = axisOnScreen(along, yaw);
      return { along, match: (x * dx + y * dy) / Math.hypot(dx, dy) };
    });
    const [first, second] = candidates as [(typeof candidates)[0], (typeof candidates)[0]];
    const { along, match } = Math.abs(first.match) > Math.abs(second.match) ? first : second;
    const turnAxis = (3 - axis - along) as Axis;
    const forward = (secondAxis(turnAxis) === axis ? 1 : -1) * side;
    return turnAround(size, turnAxis, cell[turnAxis], forward * match > 0 ? 1 : 3);
  }

  function createButton(turn: (turn: Turn) => void): HTMLButtonElement {
    const element = el('button', { type: 'button', className: 'cube' });
    element.setAttribute('aria-label', app.texts.turnCube);
    const position = (event: PointerEvent): [number, number] => {
      const box = surface.getBoundingClientRect();
      return [(event.clientX - box.left) / scale, (event.clientY - box.top) / scale];
    };
    element.addEventListener('pointerdown', (event) => {
      const [x, y] = position(event);
      const hit = event.button === 0 ? hitCube(size, yaw, x, y) : undefined;
      if (hit) {
        element.setPointerCapture(event.pointerId);
        grip = { x, y, hit };
      }
    });
    element.addEventListener('pointermove', (event) => {
      const [x, y] = position(event);
      if (grip) {
        const dx = x - grip.x;
        const dy = y - grip.y;
        if (Math.hypot(dx, dy) > dragDistance) {
          const { hit } = grip;
          grip = undefined;
          turn(draggedTurn(hit, dx, dy));
        }
      } else if (event.pointerType === 'mouse' && event.buttons === 0) {
        const hit = hitCube(size, yaw, x, y);
        hover = hit && clickedTurn(hit);
        element.style.cursor = hit ? 'grab' : 'default';
      }
    });
    element.addEventListener('pointerup', () => {
      if (grip) {
        const { hit } = grip;
        grip = undefined;
        turn(clickedTurn(hit));
      }
    });
    element.addEventListener('pointercancel', () => {
      grip = undefined;
    });
    element.addEventListener('pointerleave', () => {
      hover = undefined;
    });
    element.addEventListener('click', (event) => {
      // Enter, Leertaste und Vorlesehilfen kommen ohne Zeiger.
      if (event.detail === 0) {
        turn(hint() ?? turnAround(size, 1, size - 1, 1));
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
        add({ turn, ms: Math.min(interval, slowest) * quick, label: { reward, kind: auto ? 'auto' : 'click', special } });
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
      hover = undefined;
      grip = undefined;
      resize();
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
      return undefined;
    }
    return current.turn && { turn: current.turn, progress: ease((now - stepStart) / current.ms) };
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
        hint: onTurn && steps.length === 0 ? hint() : undefined,
        hover: grip ? undefined : hover,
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
      hover = undefined;
    },
    focus: () => button?.focus({ preventScroll: true }),
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
