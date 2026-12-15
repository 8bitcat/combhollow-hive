// Ritytan och grafiken för Hollowmere. Canvas i heltalsskala (×5–×6 på en telefon), logisk bredd 216–264 px, stående.
// All grafik ritas i koden med spelets låga palett (konceptets fem färger + mellantoner), så att varje gäst kan
// byggas av delar. Små bilder (gäster, ikoner, dokument) ritas en gång till en egen canvas och cachas.
import { text } from './font.js';

export const PAL = {
  ink: '#0f1416', d1: '#151d1c', d2: '#1d2826', d3: '#26332f',
  moss: '#3d4f4a', moss2: '#4f6359', sage: '#71877a', sage2: '#94a893',
  pale2: '#b7c6ad', pale: '#d9e3c9', white: '#eef3e2',
  brass0: '#efe0a0', brass: '#c8b45a', brass2: '#937f34', brass3: '#5e5124',
  red0: '#d6634f', red: '#9e2a2b', red2: '#5e1a1b',
  crt0: '#cfe8c8', crt1: '#8fb58a', crt2: '#4c6e4d', crt3: '#22352a',
  lake: '#3a6a63', lake2: '#5f9a8c', weed: '#4f7a3a',
};
// gästernas färger (dämpade, så att de smälter in i den gröna natten)
export const SKIN = ['#d6b79c', '#b8917a', '#8c6a55', '#e4ccb3', '#a07e6c'];
export const SKIN_LO = ['#b0937c', '#94705d', '#6c4f40', '#c4ab93', '#80604f'];
export const HAIR = ['#2a2420', '#6b4a2e', '#b59a5c', '#8e8e86', '#7a3326', '#d8d2c0'];
export const EYES = ['#2f5f8f', '#4a3424', '#3f7a4a', '#5a5a5a'];
export const COAT = ['#3d4f4a', '#4a3f35', '#2f3b52', '#5c2a2b', '#6b6550', '#2a2e2c', '#45384a', '#6e4a2a'];
export const COAT_LO = ['#2b3834', '#352c25', '#212a3a', '#411d1e', '#4c4838', '#1d201f', '#312834', '#4f351e'];

export const cv = document.getElementById('game');
export const ctx = cv.getContext('2d');
// V: logisk storlek, skala, säkra marginaler (notch/hemindikator) och innehållskolumnen (högst 264 bred)
export const V = { W: 216, H: 400, S: 5, top: 0, bot: 0, cx: 0, cw: 216 };

let probe = null;
function insets() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bot: parseFloat(cs.paddingBottom) || 0 };
}
export function resize() {
  const dpr = window.devicePixelRatio || 1, iw = window.innerWidth, ih = window.innerHeight;
  const dw = Math.round(iw * dpr), dh = Math.round(ih * dpr);
  const S = Math.max(1, Math.min(Math.floor(dw / 216), Math.floor(dh / 400)));
  V.S = S; V.W = Math.ceil(dw / S); V.H = Math.ceil(dh / S);
  cv.width = V.W; cv.height = V.H;
  cv.style.width = (V.W * S / dpr) + 'px'; cv.style.height = (V.H * S / dpr) + 'px';
  ctx.imageSmoothingEnabled = false;
  const ins = insets();
  let top = ins.top, bot = ins.bot;
  const native = !!window.Capacitor?.isNativePlatform?.();
  if (native && top === 0 && ih / iw > 2) { top = 50; bot = 30; }
  const q = new URLSearchParams(location.search);
  if (q.has('notch')) { top = 59; bot = 34; }
  V.top = Math.ceil(top * dpr / S); V.bot = Math.ceil(bot * dpr / S);
  V.cw = Math.min(V.W, 264); V.cx = Math.floor((V.W - V.cw) / 2);
}

// ---------- små hjälpare ----------
export function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
export const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// en liten bild ritad en gång: key → canvas
const sprites = new Map();
export function sprite(key, w, h, draw) {
  let s = sprites.get(key);
  if (!s) { s = document.createElement('canvas'); s.width = w; s.height = h; const k = s.getContext('2d'); k.imageSmoothingEnabled = false; draw(k); sprites.set(key, s); }
  return s;
}
export function blit(c, s, x, y, scale = 1, flip = false) {
  if (!s) return;
  if (flip) { c.save(); c.translate(Math.round(x) + s.width * scale, Math.round(y)); c.scale(-1, 1); c.drawImage(s, 0, 0, s.width * scale, s.height * scale); c.restore(); } else c.drawImage(s, Math.round(x), Math.round(y), s.width * scale, s.height * scale);
}
// sprite ur textrader: varje tecken är en färg i map ('.' = genomskinligt)
export function rows(k, list, map, ox = 0, oy = 0) {
  list.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = map[r[x]]; if (col) { k.fillStyle = col; k.fillRect(ox + x, oy + y, 1, 1); } } });
}

// rastrerat ljussken (ingen mjuk gradient): cachas per radie och färg
const glows = new Map();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function dither(v, x, y) { return v * 16 > BAYER[(x & 3) + (y & 3) * 4] + 0.5; }
export function glow(c, x, y, r, color = '#d9e3c9', strength = 1) {
  r = Math.max(2, Math.round(r));
  const key = r + color;
  let g = glows.get(key);
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = r * 2;
    const k = g.getContext('2d'); k.fillStyle = color;
    for (let py = 0; py < r * 2; py++) for (let px = 0; px < r * 2; px++) {
      const d = Math.hypot(px - r + 0.5, py - r + 0.5) / r;
      if (d >= 1) continue;
      if (dither((1 - d) * (1 - d) * 1.25, px, py)) k.fillRect(px, py, 1, 1);
    }
    glows.set(key, g);
  }
  c.save(); c.globalAlpha = 0.2 * strength; c.globalCompositeOperation = 'lighter';
  c.drawImage(g, Math.round(x - r), Math.round(y - r)); c.restore();
}
// ljuskägla nedåt (lysröret / lampan): rastrerad trapets
const cones = new Map();
export function cone(c, x, y, wTop, wBot, h, color, alpha = 0.18) {
  const key = [wTop, wBot, h, color].join();
  let g = cones.get(key);
  if (!g) {
    g = document.createElement('canvas'); g.width = Math.max(wTop, wBot); g.height = h;
    const k = g.getContext('2d'); k.fillStyle = color;
    for (let py = 0; py < h; py++) {
      const f = py / h, w = wTop + (wBot - wTop) * f, x0 = (g.width - w) / 2;
      for (let px = Math.floor(x0); px < x0 + w; px++) {
        const edge = Math.min(px - x0, x0 + w - px) / (w / 2);
        if (dither(Math.min(1, edge * 1.6) * (1 - f * 0.7), px, py)) k.fillRect(px, py, 1, 1);
      }
    }
    cones.set(key, g);
  }
  c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter';
  c.drawImage(g, Math.round(x - g.width / 2), Math.round(y)); c.restore();
}

// drivande dimma: rastrerade band som glider åt var sitt håll
let fogTex = null;
function makeFog() {
  const w = 256, h = 48, g = document.createElement('canvas'); g.width = w; g.height = h;
  const k = g.getContext('2d'); k.fillStyle = PAL.pale;
  const blobs = [];
  for (let i = 0; i < 14; i++) { const hh = hashStr('dimma' + i); blobs.push([hh % w, 8 + (hh >> 8) % (h - 16), 18 + (hh >> 14) % 30, 5 + (hh >> 20) % 9]); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (const [bx, by, rx, ry] of blobs) { let dx = Math.abs(x - bx); dx = Math.min(dx, w - dx); const d = (dx / rx) ** 2 + ((y - by) / ry) ** 2; if (d < 1) v = Math.max(v, 1 - d); }
    if (v * 16 > BAYER[(x & 3) + (y & 3) * 4] + 1) k.fillRect(x, y, 1, 1);
  }
  return g;
}
export function fog(c, x, y, w, h, t, alpha = 0.22) {
  if (!fogTex) fogTex = makeFog();
  c.save(); c.beginPath(); c.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); c.clip();
  c.globalAlpha = alpha;
  for (const [fy, sp, off] of [[0.1, 4, 0], [0.5, -6, 97], [0.85, 2.5, 180]]) {
    const ox = ((t * sp + off) % 256 + 256) % 256, yy = Math.round(y + h * fy - 24);
    for (let xx = Math.round(x) - ox; xx < x + w; xx += 256) c.drawImage(fogTex, Math.round(xx), yy);
  }
  c.restore();
}
// regn på en ruta (fönstret)
export function rain(c, x, y, w, h, t, col = PAL.sage2) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col; c.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const hh = hashStr('regn' + i), sp = 90 + (hh % 60), px = x + (hh >> 5) % w, py = y + ((t * sp + (hh >> 9) % 200) % (h + 10)) - 6;
    c.fillRect(Math.round(px - (py - y) * 0.15), Math.round(py), 1, 3);
  }
  c.restore();
}

// CRT-känslan över hela skärmen: svaga linjer + brus som byter bild
let scan = null; const noise = [];
export function crt(c, t, strength = 1) {
  if (!scan || scan.width !== V.W || scan.height !== V.H) {
    scan = document.createElement('canvas'); scan.width = V.W; scan.height = V.H;
    const k = scan.getContext('2d'); k.fillStyle = '#000';
    for (let y = 0; y < V.H; y += 2) k.fillRect(0, y, V.W, 1);
    noise.length = 0;
    for (let f = 0; f < 4; f++) {
      const n = document.createElement('canvas'); n.width = 128; n.height = 128;
      const nk = n.getContext('2d');
      for (let i = 0; i < 260; i++) { const h = hashStr('brus' + f + '-' + i); nk.fillStyle = h & 1 ? '#fff' : '#000'; nk.fillRect(h % 128, (h >> 8) % 128, 1, 1); }
      noise.push(n);
    }
  }
  c.save();
  c.globalAlpha = 0.07 * strength; c.drawImage(scan, 0, 0);
  c.globalAlpha = 0.09 * strength;
  const n = noise[((Math.floor(t * 12) % 4) + 4) % 4];
  for (let y = 0; y < V.H; y += 128) for (let x = 0; x < V.W; x += 128) c.drawImage(n, x, y);
  c.restore();
}

// ---------- ramar ----------
// 'paper' (gästbok/dokument), 'metal' (receptionens mörka plåt), 'crt' (skärmen), 'red' (varning), 'brass'
export function panel(c, x, y, w, h, kind = 'metal') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const K = {
    paper: { fill: PAL.pale, edge: PAL.ink, hi: PAL.white, lo: PAL.pale2, rule: PAL.pale2 },
    metal: { fill: PAL.d2, edge: PAL.ink, hi: PAL.moss, lo: PAL.d1 },
    crt: { fill: PAL.crt3, edge: PAL.ink, hi: PAL.crt2, lo: PAL.ink },
    red: { fill: PAL.red2, edge: PAL.ink, hi: PAL.red, lo: '#3a1011' },
    brass: { fill: PAL.brass2, edge: PAL.ink, hi: PAL.brass, lo: PAL.brass3 },
  }[kind];
  rect(c, x + 2, y + h, w - 2, 2, 'rgba(0,0,0,0.45)');
  rect(c, x + 1, y, w - 2, h, K.edge); rect(c, x, y + 1, w, h - 2, K.edge);
  rect(c, x + 1, y + 1, w - 2, h - 2, K.fill);
  rect(c, x + 2, y + 1, w - 4, 1, K.hi); rect(c, x + 1, y + 2, 1, h - 4, K.hi);
  rect(c, x + 2, y + h - 2, w - 4, 1, K.lo); rect(c, x + w - 2, y + 2, 1, h - 4, K.lo);
  if (kind === 'paper') for (let yy = y + 14; yy < y + h - 4; yy += 11) rect(c, x + 4, yy, w - 8, 1, 'rgba(113,135,122,0.25)');
  if (kind === 'metal') { rect(c, x + 3, y + 3, 1, 1, PAL.moss2); rect(c, x + w - 4, y + 3, 1, 1, PAL.moss2); rect(c, x + 3, y + h - 4, 1, 1, PAL.moss2); rect(c, x + w - 4, y + h - 4, 1, 1, PAL.moss2); }
}

// ---------- ikoner 16×16, ritade i koden ----------
const IC = {
  bell: ['................', '.......##.......', '.......##.......', '.....######.....', '....#oooooo#....', '...#oo####oo#...', '...#o#....#o#...', '..#oo#....#oo#..', '..#o#......#o#..', '..#o#......#o#..', '.#oo#......#oo#.', '.################', '................', '................', '................', '................'],
  key: ['................', '....####........', '...#oooo#.......', '..#oo##oo#......', '..#o#..#o#......', '..#oo##oo#......', '...#oooo#.......', '....#oo#........', '.....#o#........', '.....#o##.......', '.....#oo#.......', '.....#o#........', '.....#oo#.......', '.....####.......', '................', '................'],
  lamp: ['................', '..########......', '..#oooooo#......', '..#o####o#......', '..#oooooo#......', '..########......', '...#oooo#.......', '...#oooo#.......', '...#o##o#.......', '...#oooo#.......', '...#oooo#.......', '...######.......', '................', '................', '................', '................'],
  book: ['................', '..############..', '..#oooooo#ooo#..', '..#o####o#ooo#..', '..#oooooo#ooo#..', '..#o####o#ooo#..', '..#oooooo#ooo#..', '..#o###oo#ooo#..', '..#oooooo#ooo#..', '..#oooooo#ooo#..', '..############..', '................', '................', '................', '................', '................'],
  gift: ['................', '....##...##.....', '...#oo#.#oo#....', '....#oo#oo#.....', '..###########...', '..#ooooo#ooo#...', '..###########...', '...#oooo#ooo#...', '...#oooo#ooo#...', '...#oooo#ooo#...', '...##########...', '................', '................', '................', '................', '................'],
  shop: ['................', '.....#####......', '....#.....#.....', '....#.....#.....', '..###########...', '..#ooooooooo#...', '..#ooo###ooo#...', '..#ooooooooo#...', '..#ooooooooo#...', '..#ooooooooo#...', '..###########...', '................', '................', '................', '................', '................'],
  friends: ['................', '...###...###....', '..#ooo#.#ooo#...', '..#ooo#.#ooo#...', '...###...###....', '..#####.#####...', '.#ooooo#ooooo#..', '.#ooooo#ooooo#..', '.#ooooo#ooooo#..', '.#############..', '................', '................', '................', '................', '................', '................'],
  gear: ['................', '......##........', '...##.##.##.....', '...#oooooo#.....', '..##oo##oo##....', '...#o#..#o#.....', '..##o#..#o##....', '...#oo##oo#.....', '...#oooooo#.....', '...##.##.##.....', '......##........', '................', '................', '................', '................', '................'],
  close: ['................', '..##......##....', '..###....###....', '...###..###.....', '....######......', '.....####.......', '....######......', '...###..###.....', '..###....###....', '..##......##....', '................', '................', '................', '................', '................', '................'],
  check: ['................', '..........##....', '.........###....', '........###.....', '..##...###......', '..###.###.......', '...#####........', '....###.........', '.....#..........', '................', '................', '................', '................', '................', '................', '................'],
  lock: ['................', '.....####.......', '....#....#......', '....#....#......', '...########.....', '...#oooooo#.....', '...#ooo#oo#.....', '...#ooo#oo#.....', '...#oooooo#.....', '...########.....', '................', '................', '................', '................', '................', '................'],
  play: ['................', '...##...........', '...#o##.........', '...#ooo##.......', '...#ooooo##.....', '...#ooooooo#....', '...#ooooo##.....', '...#ooo##.......', '...#o##.........', '...##...........', '................', '................', '................', '................', '................', '................'],
  pause: ['................', '................', '...###..###.....', '...#o#..#o#.....', '...#o#..#o#.....', '...#o#..#o#.....', '...#o#..#o#.....', '...#o#..#o#.....', '...###..###.....', '................', '................', '................', '................', '................', '................', '................'],
  coffee: ['................', '....#..#........', '.....#..#.......', '....#..#........', '..#########.....', '..#ooooooo###...', '..#ooooooo#.#...', '..#ooooooo###...', '..#ooooooo#.....', '...#######......', '..#########.....', '................', '................', '................', '................', '................'],
  camera: ['................', '..##########....', '..#oooooooo#....', '..#o######o#....', '..#o#oooo#o#....', '..#o#oooo#o#....', '..#o######o#....', '..#oooooooo#....', '..##########....', '.....####.......', '...########.....', '................', '................', '................', '................', '................'],
  phone: ['................', '..##########....', '.#oooooooooo#...', '.#oo##..##oo#...', '..##......##....', '...########.....', '..#oo#oo#oo#....', '..#oooooooo#....', '..#oo#oo#oo#....', '..##########....', '................', '................', '................', '................', '................', '................'],
  flame: ['................', '......#.........', '.....#o#........', '.....#o#........', '....#ooo#.......', '...#oo#oo#......', '...#o###o#......', '...#oo#oo#......', '....#ooo#.......', '.....###........', '................', '................', '................', '................', '................', '................'],
  star: ['................', '.......#........', '......#o#.......', '......#o#.......', '..#####o#####...', '...#ooooooo#....', '....#ooooo#.....', '....#oo#oo#.....', '...#oo#.#oo#....', '...##.....##....', '................', '................', '................', '................', '................', '................'],
  moon: ['................', '.....####.......', '....#oo#........', '...#oo#.........', '...#oo#.........', '...#oo#.........', '...#ooo#........', '....#oooo##.....', '.....######.....', '................', '................', '................', '................', '................', '................', '................'],
  sun: ['................', '.......#........', '..#....#....#...', '...#..###..#....', '.....#ooo#......', '...##ooooo##....', '.....#ooo#......', '...#..###..#....', '..#....#....#...', '.......#........', '................', '................', '................', '................', '................', '................'],
  music: ['................', '.....#######....', '.....#ooooo#....', '.....#.....#....', '.....#.....#....', '.....#.....#....', '...###...###....', '..#ooo#.#ooo#...', '...###...###....', '................', '................', '................', '................', '................', '................', '................'],
  sound: ['................', '....#...........', '...##....#......', '.###o#....#.....', '.#ooo#.#...#....', '.#ooo#..#..#....', '.###o#.#...#....', '...##....#......', '....#...........', '................', '................', '................', '................', '................', '................', '................'],
  more: ['................', '..####..####....', '..#oo#..#oo#....', '..#oo#..#oo#....', '..####..####....', '................', '..####..####....', '..#oo#..#oo#....', '..#oo#..#oo#....', '..####..####....', '................', '................', '................', '................', '................', '................'],
  info: ['................', '.....####.......', '....#oooo#......', '...#ooo#oo#.....', '...#oooooo#.....', '...#ooo#oo#.....', '...#ooo#oo#.....', '...#ooo#oo#.....', '....#oooo#......', '.....####.......', '................', '................', '................', '................', '................', '................'],
  back: ['................', '.....#..........', '....##..........', '...#o#######....', '..#ooooooooo#...', '...#o#######....', '....##..........', '.....#..........', '................', '................', '................', '................', '................', '................', '................', '................'],
  uv: ['................', '..########......', '..#pppppp#......', '..#p####p#......', '..#pppppp#......', '..########......', '...#oooo#.......', '...#oooo#.......', '...#o##o#.......', '...#oooo#.......', '...######.......', '................', '................', '................', '................', '................'],
  door: ['................', '...########.....', '...#oooooo#.....', '...#o####o#.....', '...#o#..#o#.....', '...#o####o#.....', '...#oooo#o#.....', '...#oooooo#.....', '...#oooooo#.....', '...########.....', '................', '................', '................', '................', '................', '................'],
  tasks: ['................', '.....####.......', '..####oo####....', '..#oooooooo#....', '..#o#o####o#....', '..#oooooooo#....', '..#o#o####o#....', '..#oooooooo#....', '..#o#o###oo#....', '..#oooooooo#....', '..##########....', '................', '................', '................', '................', '................'],
  trophy: ['................', '..##########....', '.##oooooooo##...', '#.#oooooooo#.#..', '#.#oooooooo#.#..', '.##oooooooo##...', '...#oooooo#.....', '....#oooo#......', '.....#oo#.......', '.....#oo#.......', '....######......', '...#oooooo#.....', '...########.....', '................', '................', '................'],
  share: ['................', '.......#........', '......###.......', '.....#o#o#......', '.......#........', '..###..#..###...', '..#.........#...', '..#.........#...', '..###########...', '................', '................', '................', '................', '................', '................', '................'],
};
const icCache = new Map();
export function icon(c, name, x, y, col = PAL.pale, fill = null) {
  const key = name + col + fill;
  let s = icCache.get(key);
  if (!s) {
    const def = IC[name];
    if (!def) { rect(c, x + 3, y + 3, 10, 10, col); return; }
    s = sprite('ic:' + key, 16, 16, (k) => rows(k, def, { '#': col, o: fill || PAL.d1, p: '#a98ee0' }));
    icCache.set(key, s);
  }
  c.drawImage(s, Math.round(x), Math.round(y));
}
export const hasIcon = (n) => !!IC[n];
export { text };
