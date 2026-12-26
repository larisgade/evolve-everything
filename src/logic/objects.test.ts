import { expect, it } from 'vitest';
import { findObject } from './objects';

it('findet die Tastatur unabhängig von Schreibweise und Leerzeichen', () => {
  expect(findObject('Tastatur')).toBe('keyboard');
  expect(findObject('  TASTATUR ')).toBe('keyboard');
  expect(findObject('Keyboard')).toBe('keyboard');
});

it('kennt nichts anderes', () => {
  expect(findObject('')).toBeUndefined();
  expect(findObject('Lampe')).toBeUndefined();
  expect(findObject('constructor')).toBeUndefined();
});
