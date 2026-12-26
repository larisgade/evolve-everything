export type ObjectId = 'keyboard';

/** Namen, unter denen ein Objekt gefunden wird, klein geschrieben. */
const objectNames: Record<ObjectId, readonly string[]> = {
  keyboard: ['tastatur', 'keyboard'],
};

export function findObject(input: string): ObjectId | undefined {
  const name = input.trim().toLowerCase();
  const ids = Object.keys(objectNames) as ObjectId[];
  return ids.find((id) => objectNames[id].includes(name));
}
