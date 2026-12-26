/** Kleine Pixelbilder: ein Zeichen je Pixel, Leerzeichen sind durchsichtig. */
const colors: Record<string, string> = {
  o: '#5b3410',
  d: '#c97a12',
  y: '#f6b92b',
  l: '#ffe48a',
  k: '#16302f',
  g: '#1f9c70',
  m: '#3cc98a',
  w: '#e9fff0',
  s: '#7d8799',
  t: '#b9c1cf',
};

const images = {
  coin: [
    '   oooo   ',
    ' oollyyoo ',
    ' olyyyydo ',
    'olyylyyydo',
    'oyyylodydo',
    'oyyylodydo',
    'oyyylodydo',
    ' oyyyyydo ',
    ' ooyydddo ',
    '   oooo   ',
  ],
  key: [
    ' kkkkkkkk ',
    'kmmmmmmmmk',
    'kmwmmmmmgk',
    'kmmmmmmmgk',
    'kmmmmmmmgk',
    'kmmmmmmmgk',
    'kmmmmmmmgk',
    'kggggggggk',
    'kkkkkkkkkk',
    ' kkkkkkkk ',
  ],
  future: [
    '  ssssss  ',
    ' sttttttss',
    ' st    tts',
    '       tts',
    '     ttts ',
    '    tts   ',
    '    ts    ',
    '          ',
    '    tt    ',
    '    ss    ',
  ],
};

export type PixelImage = keyof typeof images;

export function pixelImage(name: PixelImage): HTMLCanvasElement {
  const rows = images[name];
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-image';
  canvas.width = rows[0]?.length ?? 0;
  canvas.height = rows.length;
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  rows.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      const color = colors[pixel];
      if (context && color) {
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    });
  });
  return canvas;
}
