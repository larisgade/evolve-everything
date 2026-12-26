import { createRandom } from '../logic/random';
import { drawSmallText, smallTextWidth, type DrawRect } from './pixelFont';

export const gold = '#f2b632';
export const accent = '#4d8bff';
/** So lange läuft das große Finale eines Objekts. */
export const celebrationMs = 8000;

export function hsl(hue: number, lightness = 60): string {
  return `hsl(${Math.round(((hue % 360) + 360) % 360)} 92% ${Math.round(lightness)}%)`;
}

/** 12345 wird zu 12K, damit die Zahl über eine Taste passt. */
function shortNumber(value: number, decimalSeparator: string): string {
  let text = String(value < 1000 ? value : Math.floor(value));
  if (value >= 1e6) {
    text = `${(value / 1e6).toFixed(1)}M`;
  } else if (value >= 1e4) {
    text = `${Math.round(value / 1000)}K`;
  }
  return text.replace('.', decimalSeparator);
}

/** Betrag auf einem kleinen Schild, waagerecht um `center` ausgerichtet. */
export function drawReward(
  rect: DrawRect,
  reward: number,
  decimalSeparator: string,
  center: number,
  top: number,
  color: string,
  highlight: boolean,
): void {
  const text = `+${shortNumber(reward, decimalSeparator)}`;
  const width = smallTextWidth(text);
  const left = Math.round(center - width / 2);
  const background = highlight ? gold : '#12151b';
  rect(background, left - 2, top - 1, width + 4, 7);
  rect(background, left - 1, top - 2, width + 2, 9);
  drawSmallText(rect, text, left, top, highlight ? '#12151b' : color);
}

/** Feuerwerk über die ganze Fläche. */
export function drawFireworks(
  rect: DrawRect,
  { width, height }: { width: number; height: number },
  elapsed: number,
): void {
  const interval = 260;
  const life = 1100;
  for (let index = Math.max(0, Math.floor((elapsed - life) / interval)); index * interval <= elapsed; index += 1) {
    const age = (elapsed - index * interval) / life;
    if (age >= 1) {
      continue;
    }
    const random = createRandom(index + 1);
    const originX = random() * width;
    const originY = random() * height * 0.8;
    const hue = random() * 360;
    for (let spark = 0; spark < 28; spark += 1) {
      const angle = (spark / 28) * Math.PI * 2;
      const speed = 14 + random() * 26;
      const reach = (1 - (1 - age) ** 2) * speed;
      const size = age < 0.5 ? 2 : 1;
      rect(
        hsl(hue + random() * 50, 85 - age * 30),
        Math.round(originX + Math.cos(angle) * reach),
        Math.round(originY + Math.sin(angle) * reach + age ** 2 * 12),
        size,
        size,
      );
    }
  }
}
