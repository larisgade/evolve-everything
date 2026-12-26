export type DrawRect = (color: string, x: number, y: number, width: number, height: number) => void;

/** Große Zeichen, 5 × 7 Pixel: je Zeile eine zweistellige Hexzahl. */
const large: Record<string, string> = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E',
  E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110E', H: '1111111F111111',
  I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010',
  Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F', Ä: '0A000E111F1111', Ö: '0A000E1111110E',
  Ü: '0A00111111110E', ß: '0E111116111116',
  '0': '0E11131519110E', '1': '040C040404040E', '2': '0E11010608101F', '3': '1F02040201110E',
  '4': '02060A121F0202', '5': '1F101E0101110E', '6': '0608101E11110E', '7': '1F010204080808',
  '8': '0E11110E11110E', '9': '0E11110F01020C',
  '+': '0004041F040400', '-': '0000001F000000', '#': '0A0A1F0A1F0A0A', ',': '00000000060204',
  '.': '00000000000606', '^': '040A1100000000', '´': '02040800000000',
  '↑': '040E1504040404', '↓': '04040404150E04', '←': '0004081F080400', '→': '0004021F020400',
};

/** Kleine Zeichen, 3 × 5 Pixel: je Zeile eine Ziffer von 0 bis 7. */
const small: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755',
  I: '72227', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', R: '65655',
  S: '34216', T: '72222',
  '0': '75557', '1': '26227', '2': '61247', '3': '61216', '4': '55711', '5': '74616', '6': '34757',
  '7': '71222', '8': '75757', '9': '75716', '+': '02720', '.': '00002', ',': '00024', '↑': '27222', '↓': '22272',
};

function drawGlyph(rect: DrawRect, rows: number[], width: number, x: number, y: number, color: string): void {
  rows.forEach((bits, row) => {
    for (let column = 0; column < width; column += 1) {
      if (bits & (1 << (width - 1 - column))) {
        rect(color, x + column, y + row, 1, 1);
      }
    }
  });
}

export function drawLargeCharacter(rect: DrawRect, character: string, x: number, y: number, color: string): void {
  const rows = (large[character]?.match(/../g) ?? []).map((row) => Number.parseInt(row, 16));
  drawGlyph(rect, rows, 5, x, y, color);
}

export function smallTextWidth(text: string): number {
  return Math.max(0, [...text].length * 4 - 1);
}

export function drawSmallText(rect: DrawRect, text: string, x: number, y: number, color: string): void {
  [...text].forEach((character, index) => {
    drawGlyph(rect, [...(small[character] ?? '')].map(Number), 3, x + index * 4, y, color);
  });
}
