import { expect, it } from 'vitest';
import { findObject } from './objects';

it('findet Objekte unabhängig von Schreibweise und Leerzeichen', () => {
  for (const name of ['Tastatur', '  TASTATUR ', 'Keyboard']) {
    expect(findObject(name), name).toBe('keyboard');
  }
  for (const name of ["Rubik's Cube", 'Rubik’s Cube', 'rubiks cube', 'Zauberwürfel', 'WÜRFEL', 'cube']) {
    expect(findObject(name), name).toBe('cube');
  }
});

it('verzeiht Tippfehler', () => {
  for (const name of [
    'Tasttatur', 'Tastaturr', 'Tasstatturr', 'Tasterur', 'Tastertur', 'Tatsatur', 'Tastatuhr', 'Taschtatur',
    'Tstatur', 'Keybord', 'Kiboard', 'Keybaord',
  ]) {
    expect(findObject(name), name).toBe('keyboard');
  }
  for (const name of [
    'Rubix Cube', 'Rubicks Cube', 'Rubrics Cube', 'Rubiks Kube', 'Rubik Cub', 'Rubikscueb', 'Zauberwurfel',
    'Zauberwuerfel', 'Zaubawürfl', 'Würfl', 'Rubiks Würfel', 'Rubikks Cubee',
  ]) {
    expect(findObject(name), name).toBe('cube');
  }
});

it('kennt nichts anderes', () => {
  for (const name of [
    '', '  ', '???', 'Lampe', 'Tasche', 'Tasse', 'Taste', 'Tisch', 'Tube', 'Waffel', 'Auto', 'Statue', 'Stadt',
    'Kabel', 'Kugel', 'Rubin', 'constructor',
  ]) {
    expect(findObject(name), name).toBeUndefined();
  }
});
