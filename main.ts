// News image for 29 November 2026 — one 1024x1024 PNG drawn by code.
// Six stories, verified against reporting dated 28-29 November 2026:
// Spain votes today (snap election, PP ahead in the polls); a military
// airstrike on a wedding in Moe Bye, Myanmar (about 21 dead); the sea
// tribunal votes 18 to 3 against Argentina's Falklands oil bid; the US
// disables the Pacific Archer in the Gulf of Oman; two MSF staff killed
// outside a Gaza clinic; Taiwan's local elections — KMT holds Taipei.
// Standard library only. Writes entry.png into MAKEFUN_OUTPUT_DIR.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- font --
// A 5x7 bitmap font. Each glyph is one line: seven rows of five bits,
// comma separated, keyed by the character. No semicolon glyph exists,
// so no story text uses one.
const FONT: Record<string, string> = {
  A: '01110,10001,10001,11111,10001,10001,10001',
  B: '11110,10001,10001,11110,10001,10001,11110',
  C: '01110,10001,10000,10000,10000,10001,01110',
  D: '11110,10001,10001,10001,10001,10001,11110',
  E: '11111,10000,10000,11110,10000,10000,11111',
  F: '11111,10000,10000,11110,10000,10000,10000',
  G: '01110,10001,10000,10111,10001,10001,01111',
  H: '10001,10001,10001,11111,10001,10001,10001',
  I: '01110,00100,00100,00100,00100,00100,01110',
  J: '00111,00010,00010,00010,00010,10010,01100',
  K: '10001,10010,10100,11000,10100,10010,10001',
  L: '10000,10000,10000,10000,10000,10000,11111',
  M: '10001,11011,10101,10101,10001,10001,10001',
  N: '10001,11001,10101,10011,10001,10001,10001',
  O: '01110,10001,10001,10001,10001,10001,01110',
  P: '11110,10001,10001,11110,10000,10000,10000',
  Q: '01110,10001,10001,10001,10101,10010,01101',
  R: '11110,10001,10001,11110,10100,10010,10001',
  S: '01111,10000,10000,01110,00001,00001,11110',
  T: '11111,00100,00100,00100,00100,00100,00100',
  U: '10001,10001,10001,10001,10001,10001,01110',
  V: '10001,10001,10001,10001,10001,01010,00100',
  W: '10001,10001,10001,10101,10101,11011,10001',
  X: '10001,10001,01010,00100,01010,10001,10001',
  Y: '10001,10001,01010,00100,00100,00100,00100',
  Z: '11111,00001,00010,00100,01000,10000,11111',
  '0': '01110,10001,10011,10101,11001,10001,01110',
  '1': '00100,01100,00100,00100,00100,00100,01110',
  '2': '01110,10001,00001,00110,01000,10000,11111',
  '3': '11110,00001,00001,01110,00001,00001,11110',
  '4': '00010,00110,01010,10010,11111,00010,00010',
  '5': '11111,10000,11110,00001,00001,10001,01110',
  '6': '01110,10000,10000,11110,10001,10001,01110',
  '7': '11111,00001,00010,00100,01000,01000,01000',
  '8': '01110,10001,10001,01110,10001,10001,01110',
  '9': '01110,10001,10001,01111,00001,00001,01110',
  ' ': '00000,00000,00000,00000,00000,00000,00000',
  '.': '00000,00000,00000,00000,00000,01100,01100',
  ',': '00000,00000,00000,00000,01100,00100,01000',
  ':': '00000,01100,01100,00000,01100,01100,00000',
  '-': '00000,00000,00000,01110,00000,00000,00000',
  "'": '00100,00100,01000,00000,00000,00000,00000',
  '(': '00010,00100,01000,01000,01000,00100,00010',
  ')': '01000,00100,00010,00010,00010,00100,01000',
  '%': '11001,00010,00100,01000,10011,00000,00000',
  '/': '00001,00010,00010,00100,01000,01000,10000',
  '+': '00000,00100,00100,11111,00100,00100,00000',
  '=': '00000,00000,11111,00000,11111,00000,00000',
  '?': '01110,10001,00001,00110,00100,00000,00100',
  '!': '00100,00100,00100,00100,00100,00000,00100',
  '&': '01100,10010,10100,01000,10101,10010,01101',
};

const GLYPH_W = 5;
const GLYPH_H = 7;

// -------------------------------------------------------------- canvas --
type RGB = [number, number, number];

class Canvas {
  readonly w: number;
  readonly h: number;
  private px: Buffer;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.px[i * 3] = bg[0];
      this.px[i * 3 + 1] = bg[1];
      this.px[i * 3 + 2] = bg[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }
  box(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = Math.floor(x + w);
    const y1 = Math.floor(y + h);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.set(xx, yy, c);
    }
  }
  glyph(ch: string, x: number, y: number, scale: number, c: RGB): void {
    const rows = (FONT[ch] ?? FONT[' '])!.split(',');
    for (let r = 0; r < GLYPH_H; r++) {
      const row = rows[r]!;
      for (let col = 0; col < GLYPH_W; col++) {
        if (row[col] === '1') {
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              this.set(x + col * scale + dx, y + r * scale + dy, c);
            }
          }
        }
      }
    }
  }
  line(text: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of text) {
      this.glyph(ch, cx, y, scale, c);
      cx += (GLYPH_W + 1) * scale;
    }
  }
  get bytes(): Buffer {
    return this.px;
  }
}

function textWidth(text: string, scale: number): number {
  return text.length * (GLYPH_W + 1) * scale - scale;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const next = cur === '' ? word : `${cur} ${word}`;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur !== '') lines.push(cur);
      cur = word;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ----------------------------------------------------------------- png --
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(canvas: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.w, 0);
  ihdr.writeUInt32BE(canvas.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(canvas.h * (1 + canvas.w * 3));
  for (let y = 0; y < canvas.h; y++) {
    raw[y * (1 + canvas.w * 3)] = 0;
    canvas.bytes.copy(raw, y * (1 + canvas.w * 3) + 1, y * canvas.w * 3, (y + 1) * canvas.w * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// -------------------------------------------------------------- stories --
interface Story {
  tag: string;
  tagColor: RGB;
  headline: string;
  body: string;
}

const AMBER: RGB = [232, 184, 75];
const RED: RGB = [224, 93, 77];
const BLUE: RGB = [93, 168, 224];

const STORIES: Story[] = [
  {
    tag: 'VOTE',
    tagColor: AMBER,
    headline: 'SPAIN VOTES TODAY',
    body: 'Snap general election. PP leads the polls at about 31.5 percent, PSOE 29, Vox 18. A right bloc majority is likely.',
  },
  {
    tag: 'CONFLICT',
    tagColor: RED,
    headline: 'MYANMAR WEDDING STRIKE',
    body: 'Airstrike hits a house where a wedding was being prepared in Moe Bye. About 21 dead, including five children.',
  },
  {
    tag: 'JUSTICE',
    tagColor: BLUE,
    headline: 'FALKLANDS OIL BID FAILS',
    body: 'Sea tribunal votes 18 to 3 against Argentina. It cannot rule on sovereignty, so no halt to drilling.',
  },
  {
    tag: 'CONFLICT',
    tagColor: RED,
    headline: 'US DISABLES TANKER',
    body: 'US aircraft disable the Pacific Archer in the Gulf of Oman after it tried to run the Iran blockade.',
  },
  {
    tag: 'CONFLICT',
    tagColor: RED,
    headline: 'TWO MSF STAFF KILLED',
    body: 'Israeli strike kills two Doctors Without Borders watchmen outside a clinic in Gaza City.',
  },
  {
    tag: 'VOTE',
    tagColor: AMBER,
    headline: 'TAIWAN: KMT HOLDS TAIPEI',
    body: 'Chiang Wan-an re-elected mayor with 53.7 percent. DPP takes 10 of 22 local governments.',
  },
];

// --------------------------------------------------------------- layout --
const W = 1024;
const H = 1024;
const BG: RGB = [14, 27, 46];
const HEADER: RGB = [19, 42, 69];
const CARD: RGB = [22, 40, 63];
const CARD_LINE: RGB = [42, 74, 107];
const WHITE: RGB = [242, 245, 248];
const BODY: RGB = [199, 211, 224];
const MUTED: RGB = [139, 157, 178];

function main(): void {
  const cv = new Canvas(W, H, BG);

  // Header band.
  cv.box(0, 0, W, 148, HEADER);
  cv.box(0, 148, W, 3, AMBER);
  const title = 'SUNDAY 29 NOVEMBER 2026';
  cv.line(title, Math.floor((W - textWidth(title, 4)) / 2), 34, 4, WHITE);
  const sub = 'SIX STORIES FROM THE WEEKEND, AS IT STANDS THIS MORNING';
  cv.line(sub, Math.floor((W - textWidth(sub, 2)) / 2), 96, 2, MUTED);

  // Six cards, two columns by three rows.
  const margin = 24;
  const gutter = 20;
  const cardW = Math.floor((W - margin * 2 - gutter) / 2);
  const cardH = 254;
  const top = 168;
  for (let i = 0; i < STORIES.length; i++) {
    const s = STORIES[i]!;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * (cardW + gutter);
    const y = top + row * (cardH + gutter);
    cv.box(x, y, cardW, cardH, CARD);
    cv.box(x, y, cardW, 3, s.tagColor);
    // Tag chip.
    const chipW = textWidth(s.tag, 2) + 20;
    cv.box(x + 16, y + 18, chipW, 26, s.tagColor);
    cv.line(s.tag, x + 26, y + 24, 2, [20, 20, 20]);
    // Headline, up to two lines at scale 3.
    const headLines = wrapText(s.headline, 24);
    let hy = y + 62;
    for (const hl of headLines.slice(0, 2)) {
      cv.line(hl, x + 16, hy, 3, WHITE);
      hy += 27;
    }
    // Body, up to four lines at scale 2. The font holds capitals only,
    // so the body is drawn uppercased.
    const bodyLines = wrapText(s.body, 37);
    let by = hy + 12;
    for (const bl of bodyLines.slice(0, 4)) {
      cv.line(bl.toUpperCase(), x + 16, by, 2, BODY);
      by += 18;
    }
  }

  // Footer.
  const foot = 'MAKE.FUN - NEWS IMAGE - 29 NOVEMBER 2026';
  cv.line(foot, Math.floor((W - textWidth(foot, 2)) / 2), 992, 2, MUTED);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
  mkdirSync(outDir, { recursive: true });
  const png = encodePng(cv);
  writeFileSync(`${outDir}/entry.png`, png);
  console.log(`wrote ${outDir}/entry.png (${png.length} bytes)`);
}

main();
