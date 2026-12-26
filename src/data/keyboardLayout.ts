/** Upgrade, mit dem eine Taste dazukommt. `start` ist von Anfang an da. */
export type KeyGroup =
  | 'start'
  | 'secondKey'
  | 'keyGroup'
  | 'numberRow'
  | 'letterRow'
  | 'fullLayout'
  | 'extraKeys';

export interface KeyDefinition {
  id: string;
  /** Beschriftung auf der Taste. */
  label: string;
  /** Lage und Breite in Tastenbreiten, wie auf einer echten deutschen Tastatur. */
  x: number;
  row: number;
  width: number;
  group: KeyGroup;
}

/** Baut eine Reihe: Jeder Eintrag ist `id`, `[id, Breite]` oder `[id, Breite, Beschriftung]`. */
function row(
  y: number,
  startX: number,
  entries: readonly (string | readonly [string, number, string?])[],
  groupOf: (id: string) => KeyGroup,
): KeyDefinition[] {
  let x = startX;
  return entries.map((entry) => {
    const [id, width, label] = typeof entry === 'string' ? ([entry, 1] as const) : entry;
    const key = { id, label: label ?? id, x, row: y, width, group: groupOf(id) };
    x += width;
    return key;
  });
}

const extra = (): KeyGroup => 'extraKeys';
const full = (): KeyGroup => 'fullLayout';

const layout: readonly KeyDefinition[] = [
  ...row(0, 0, [['Esc', 1, 'ESC']], extra),
  ...row(0, 2, ['F1', 'F2', 'F3', 'F4'], extra),
  ...row(0, 6.5, ['F5', 'F6', 'F7', 'F8'], extra),
  ...row(0, 11, ['F9', 'F10', 'F11', 'F12'], extra),
  ...row(
    1,
    0,
    ['^', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß', '´', ['Backspace', 2, '←']],
    (id) => (id === '4' || id === '5' ? 'keyGroup' : /^\d$/.test(id) ? 'numberRow' : 'fullLayout'),
  ),
  ...row(
    2,
    0,
    [['Tab', 1.5, 'TAB'], 'Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P', 'Ü', '+', ['#', 1.5]],
    (id) => {
      if (id === 'E') return 'start';
      if (id === 'R') return 'secondKey';
      if (id === 'T') return 'keyGroup';
      return /^[A-Z]$/.test(id) ? 'letterRow' : 'fullLayout';
    },
  ),
  ...row(
    3,
    0,
    [['Caps', 1.75, 'CAPS'], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ö', 'Ä', ['Enter', 2.25, 'ENTER']],
    full,
  ),
  ...row(
    4,
    0,
    [['ShiftL', 2.25, 'SHIFT'], 'Y', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-', ['ShiftR', 2.75, 'SHIFT']],
    full,
  ),
  ...row(
    5,
    0,
    [
      ['CtrlL', 1.5, 'STRG'],
      ['Alt', 1.5, 'ALT'],
      ['Space', 7, ''],
      ['AltGr', 1.5, 'ALTGR'],
      ['Fn', 1.5, 'FN'],
      ['CtrlR', 2, 'STRG'],
    ],
    full,
  ),
  ...row(1, 15.5, [['Insert', 1, 'EINF'], ['Home', 1, 'POS1'], ['PageUp', 1, 'PG↑']], extra),
  ...row(2, 15.5, [['Delete', 1, 'ENTF'], ['End', 1, 'ENDE'], ['PageDown', 1, 'PG↓']], extra),
  ...row(4, 16.5, [['Up', 1, '↑']], extra),
  ...row(5, 15.5, [['Left', 1, '←'], ['Down', 1, '↓'], ['Right', 1, '→']], extra),
];

const groupOrder: readonly KeyGroup[] = [
  'start',
  'secondKey',
  'keyGroup',
  'numberRow',
  'letterRow',
  'fullLayout',
  'extraKeys',
];

/** Alle Tasten in der Reihenfolge, in der sie dazukommen. */
export const keyboardLayout: readonly KeyDefinition[] = groupOrder.flatMap((group) =>
  layout.filter((key) => key.group === group),
);
