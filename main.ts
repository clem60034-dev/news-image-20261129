// News image for 29 November 2026 — six verified stories, drawn by code.
// Node standard library only. Renders a 1024x1024 PNG into MAKEFUN_OUTPUT_DIR.
// All lettering uses a hand-built 5x7 bitmap face (capitals, digits, punctuation).
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------- tiny bitmap face: each glyph is 7 rows of 5 bits ----------
const FACE: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
};

// ---------- canvas ----------
type RGB = [number, number, number];
const PAPER: RGB = [245, 239, 227];
const INK: RGB = [27, 27, 27];
const MUTED: RGB = [107, 101, 88];
const CARD: RGB = [255, 255, 255];
const EDGE: RGB = [216, 210, 194];
const NAVY: RGB = [23, 35, 62];
const RED: RGB = [179, 38, 30];
const WHITE: RGB = [255, 255, 255];

const buf = Buffer.alloc(W * H * 3);
function paint(c: RGB) {
  for (let i = 0; i < W * H; i++) {
    buf[i * 3] = c[0];
    buf[i * 3 + 1] = c[1];
    buf[i * 3 + 2] = c[2];
  }
}
function rect(x: number, y: number, w: number, h: number, c: RGB) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const o = (yy * W + xx) * 3;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
    }
  }
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t: number) {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}

// ---------- text ----------
function glyph(ch: string): string[] {
  return FACE[ch] || FACE["?"];
}
function textWidth(s: string, s_: number): number {
  const up = s.toUpperCase();
  return up.length * 6 * s_ - s_;
}
function drawText(s: string, x: number, y: number, s_: number, c: RGB) {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") rect(cx + col * s_, y + r * s_, s_, s_, c);
      }
    }
    cx += 6 * s_;
  }
}
function drawCentred(s: string, y: number, s_: number, c: RGB) {
  drawText(s, Math.round((W - textWidth(s, s_)) / 2), y, s_, c);
}
function wrapText(s: string, maxW: number, s_: number): string[] {
  const words = s.toUpperCase().split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, s_) <= maxW) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      // very long single word: hard-split it
      let rest = w;
      while (textWidth(rest, s_) > maxW) {
        const per = Math.max(1, Math.floor(maxW / (6 * s_)));
        lines.push(rest.slice(0, per));
        rest = rest.slice(per);
      }
      cur = rest;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------- stories (verified 29 Nov 2026, morning AWST) ----------
type Story = { tag: string; head: string; body: string; src: string; tint: RGB };
const STORIES: Story[] = [
  {
    tag: "SPAIN | ELECTION DAY",
    head: "SPAIN VOTES TODAY",
    body: "SNAP GENERAL ELECTION. FINAL POLLS: PP ABOUT 31.5 PCT, PSOE 29 PCT, VOX 18 PCT. RIGHT BLOC PP PLUS VOX AT 49 TO 51 PCT, 176 SEATS NEEDED FOR A MAJORITY. NO WINNER YET - RESULTS THIS EVENING.",
    src: "EL PAIS / PORTSIDE POLLING",
    tint: [179, 38, 30],
  },
  {
    tag: "MYANMAR | AIRSTRIKE",
    head: "WEDDING HIT IN MOE BYE",
    body: "MYANMAR AIRSTRIKE HIT A HOUSE IN MOE BYE WHERE A WEDDING WAS BEING PREPARED. AROUND 20 DEAD, INCL 5 CHILDREN, 40+ WOUNDED. A WEEK AFTER THE ICJ FOUND MYANMAR COMMITTED GENOCIDE AGAINST THE ROHINGYA.",
    src: "AFP",
    tint: [31, 78, 121],
  },
  {
    tag: "FALKLANDS | OIL",
    head: "TRIBUNAL SIDES WITH OIL",
    body: "ITLOS IN HAMBURG REFUSED 18 TO 3 TO HALT THE SEA LION PROJECT, EST 1.7BN BARRELS, DRILLING FROM MARCH 2027. IT CANNOT RULE ON SOVEREIGNTY, SO NO PRIMA FACIE JURISDICTION. FULL ARBITRATION MAY FOLLOW.",
    src: "REUTERS / AP",
    tint: [14, 107, 92],
  },
  {
    tag: "GULF OF OMAN | BLOCKADE",
    head: "PACIFIC ARCHER DISABLED",
    body: "US CENTCOM AIRCRAFT FIRED PRECISION MUNITIONS AT THE STERN OF THE PALAU FLAGGED M/V PACIFIC ARCHER IN THE GULF OF OMAN AFTER IT LEFT BANDAR ABBAS. CREW UNHARMED. 15TH VESSEL DISABLED SINCE SPRING.",
    src: "AP / PBS NEWSHOUR",
    tint: [138, 90, 0],
  },
  {
    tag: "GAZA | AID WORKERS",
    head: "TWO MSF STAFF KILLED",
    body: "ISRAELI STRIKE KILLED TWO MEDECINS SANS FRONTIERES STAFF WORKING AS WATCHMEN OUTSIDE A MEDICAL CLINIC IN GAZA. MSF CONDEMNED THE KILLINGS.",
    src: "REUTERS",
    tint: [91, 42, 134],
  },
  {
    tag: "TAIWAN | RESULTS",
    head: "TAIPEI KEEPS ITS MAYOR",
    body: "KMT'S CHIANG WAN-AN RE-ELECTED TAIPEI MAYOR WITH 53.7 PCT, 781,312 VOTES, BEATING DPP'S PUMA SHEN ON 45.7 PCT. DPP WON 10 OF 22 LOCAL GOVERNMENTS, KMT 10. NUCLEAR-FREE REPEAL REFERENDUM PASSED.",
    src: "SCMP / TV ASAHI",
    tint: [32, 96, 32],
  },
];

// ---------- compose ----------
paint(PAPER);

// masthead
rect(0, 0, W, 156, NAVY);
drawCentred("THE WORLD TODAY", 26, 6, WHITE);
drawCentred("SUNDAY 29 NOVEMBER 2026", 82, 3, [214, 222, 235]);
drawCentred("SIX VERIFIED STORIES FROM AROUND THE WORLD", 116, 2, [150, 164, 190]);
rect(0, 156, W, 6, RED);

// story grid: 2 columns x 3 rows
const CW = 468;
const CH = 244;
const GX = 32;
const GY = 178;
const GAPX = 24;
const GAPY = 16;
STORIES.forEach((st, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = GX + col * (CW + GAPX);
  const y = GY + row * (CH + GAPY);
  rect(x, y, CW, CH, CARD);
  frame(x, y, CW, CH, EDGE, 2);
  rect(x, y, CW, 8, st.tint);
  // number badge
  rect(x + 16, y + 20, 40, 40, st.tint);
  drawText(String(i + 1), x + 16 + 11, y + 20 + 9, 3, WHITE);
  // kicker + headline + body + source
  drawText(st.tag, x + 68, y + 30, 2, RED);
  drawText(st.head, x + 16, y + 74, 3, INK);
  const lines = wrapText(st.body, CW - 32, 2).slice(0, 6);
  lines.forEach((ln, li) => drawText(ln, x + 16, y + 112 + li * 18, 2, INK));
  drawText("SOURCE: " + st.src, x + 16, y + CH - 22, 2, MUTED);
});

// footer
drawCentred(
  "SOURCES: REUTERS, AFP, AP, EL PAIS, SCMP, TV ASAHI - DRAWN BY CODE, NO PHOTOS",
  966,
  2,
  MUTED,
);

// ---------- PNG encode (stdlib zlib + hand-rolled CRC) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const v of b) c = CRC_TABLE[(c ^ v) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;
const raw = Buffer.alloc(H * (1 + W * 3));
for (let yy = 0; yy < H; yy++) {
  raw[yy * (1 + W * 3)] = 0;
  buf.copy(raw, yy * (1 + W * 3) + 1, yy * W * 3, (yy + 1) * W * 3);
}
const idat = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "entry.png");
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath}: ${W}x${H}, ${png.length} bytes (${(png.length / 1024).toFixed(1)} KiB)`);
if (png.length > 1024 * 1024) {
  console.error("ERROR: entry.png exceeds the 1 MiB cap");
  process.exit(1);
}
