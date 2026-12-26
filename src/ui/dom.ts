import { icon, type IconName } from './icons';

type Child = Node | string;

/** Erzeugt ein Element. Texte werden immer als Text eingesetzt, nie als HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  Object.assign(element, props);
  element.append(...children);
  return element;
}

export function button(
  label: string,
  className: string,
  onClick: () => void,
  iconName?: IconName,
): HTMLButtonElement {
  const element = el('button', { type: 'button', className }, el('span', {}, label));
  if (iconName) {
    element.prepend(icon(iconName));
  }
  element.addEventListener('click', onClick);
  return element;
}

const sparkle = '<path d="M50 0Q54 46 100 50Q54 54 50 100Q46 54 0 50Q46 46 50 0Z"/>';
const stripes = '<path d="M0 100L100 0H72L0 72zM0 60L60 0H52L0 52zM0 42L42 0H20L0 20z"/>';
const pixels =
  '<path d="M0 60h22v22H0zM22 78h22v22H22zM30 40h14v14H30zM58 84h10v10H58zM6 30h9v9H6zM56 58h7v7h-7z"/>';

const decorations = {
  menu: [
    [stripes, 'corner-top-left'],
    [stripes, 'corner-bottom-right'],
    [sparkle, 'sparkle-left'],
    [sparkle, 'sparkle-right'],
  ],
  pixels: [
    [pixels, 'corner-bottom-left'],
    [pixels, 'corner-bottom-right'],
    [pixels, 'corner-top-right'],
  ],
} as const;

/** Seite mit dezenten Verzierungen in den Ecken. */
export function page(
  decoration: keyof typeof decorations,
  className: string,
  ...children: Child[]
): HTMLElement {
  const shapes = decorations[decoration].map(([shape, position]) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', `decoration ${position}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = shape;
    return svg;
  });
  return el('div', { className: `page ${className}` }, ...shapes, el('div', { className: 'content' }, ...children));
}
