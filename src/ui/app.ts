import type { KeyboardState, PressEvent } from '../logic/keyboard';
import type { Settings } from '../logic/save';
import type { Texts } from './texts';

export type ScreenId =
  | 'menu'
  | 'objects'
  | 'styles'
  | 'keyboard'
  | 'skilltree'
  | 'achievements'
  | 'statistics'
  | 'settings'
  | 'goodbye';

/** Was die einzelnen Bildschirme vom Rest des Spiels brauchen. */
export interface App {
  readonly texts: Texts;
  readonly settings: Settings;
  readonly keyboard: KeyboardState;
  /** `false`, wenn der Browser das Speichern verweigert. */
  readonly canSave: boolean;
  /** Aktuelle Zeit in Millisekunden. Springt nicht, wenn jemand die Uhr verstellt. */
  now(): number;
  formatNumber(value: number, decimals?: number): string;
  /** Geldbetrag: Zehntel nur bei kleinen, krummen Beträgen. */
  formatMoney(value: number): string;
  show(screen: ScreenId): void;
  /** Öffnet die Einstellungen und merkt sich, wohin es danach zurückgeht. */
  openSettings(): void;
  /** Bildschirm, von dem aus die Einstellungen geöffnet wurden. */
  readonly settingsFrom: ScreenId;
  /** Speichert sofort und meldet, ob es geklappt hat. */
  saveNow(): void;
  changeSettings(change: Partial<Settings>): void;
  setKeyboard(state: KeyboardState): void;
  /** Löscht den Spielstand und beginnt von vorn. */
  resetProgress(): void;
  /** Beginn der Abschlussanimation, `-Infinity` ohne Animation. */
  celebrationAt: number;
}

export interface Screen {
  root: HTMLElement;
  /** Element, das beim Öffnen den Tastaturfokus bekommt. */
  focus?: HTMLElement;
  /** Läuft, sobald der Bildschirm sichtbar ist. */
  onOpen?: () => void;
  /** Die Automatik hat Tasten gedrückt. */
  onAutomation?: (events: PressEvent[]) => void;
  /** Räumt auf, wenn der Bildschirm verlassen wird. */
  dispose?: () => void;
}
