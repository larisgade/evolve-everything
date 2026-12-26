export type ObjectId = 'keyboard' | 'cube';

/** Namen, unter denen ein Objekt gefunden wird. */
const objectNames: Record<ObjectId, readonly string[]> = {
  keyboard: ['Tastatur', 'Keyboard'],
  cube: ["Rubik's Cube", 'Rubik Cube', 'Rubiks', 'Rubik', 'Rubikwürfel', 'Zauberwürfel', 'Magic Cube', 'Cube', 'Würfel'],
};

/** Findet ein Objekt, auch wenn der Name ein bisschen falsch geschrieben ist. */
export function findObject(input: string): ObjectId | undefined {
  const name = soundOf(input);
  let best: { id: ObjectId; mistakes: number } | undefined;
  for (const id of Object.keys(objectNames) as ObjectId[]) {
    for (const known of objectNames[id].map(soundOf)) {
      const mistakes = editDistance(name, known);
      // Längere Namen verzeihen mehr. Bei kurzen wäre sonst fast jedes Wort ein Treffer.
      if (mistakes <= (known.length < 6 ? 0 : Math.floor(known.length / 4)) && mistakes < (best?.mistakes ?? Infinity)) {
        best = { id, mistakes };
      }
    }
  }
  return best?.id;
}

/** Vereinfacht ein Wort so, dass gleich klingende Schreibweisen gleich aussehen. */
function soundOf(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .replace(/sch/g, 's')
    .replace(/ue/g, 'u')
    .replace(/ie|ey|y/g, 'i')
    .replace(/x/g, 'ks')
    .replace(/[cq]/g, 'k')
    .replace(/ph|v/g, 'f')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
}

/** Zahl der Tippfehler: fehlende, überzählige, falsche und vertauschte Buchstaben. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  const at = (i: number, j: number): number => rows[i]?.[j] ?? Infinity;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      const row = rows[i];
      if (row) {
        row[j] = Math.min(
          at(i - 1, j) + 1,
          at(i, j - 1) + 1,
          at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1),
          swapped ? at(i - 2, j - 2) + 1 : Infinity,
        );
      }
    }
  }
  return at(a.length, b.length);
}
