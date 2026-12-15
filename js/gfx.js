// Combhollow Hive – ritytan och grafikens grund i Drömgården-stilen (grafikstilar/dromgarden/README.md):
// 1 bildpunkt = 2×2 skärmpixlar (3×3 på iPad), heltal, ingen utjämning. Ljus uppifrån vänster, ramper med 3–5 toner,
// sel-out-kontur (ARK.Pix.kontur i js/kit.js), varmt: bruna skuggor och gräddvitt. Allt ritas i koden.
import { text } from './font.js';

const A = window.ARK;
export const hx = A.css;
// paletten: Drömgårdens ramper + konceptets färger (#3a2414 bark, #8a5a2b trä, #fbe7a1 vax, #f2b134 honung, #7fb069 äng)
export const PAL = {
  ink: '#2a1c1e', cream: '#fff8ec', cream2: '#f0e4cc', cream3: '#d8c8ac',
  pp0: '#fff4dc', pp1: '#f2e0b8', pp2: '#e0c890', pp3: '#c8a468', pp4: '#9c7a48', ppEdge: '#6b4226',
  tr0: '#e8b878', tr1: '#c98e52', tr2: '#a46a3a', tr3: '#7c4a2a', tr4: '#56321e',
  bk0: '#a8703a', bk1: '#8a5a2b', bk2: '#6b4423', bk3: '#4e2f19', bk4: '#3a2414', bk5: '#2a1a0f',
  g0: '#fff0a0', g1: '#fbe7a1', g2: '#f6d050', g3: '#f2b134', g4: '#d8a030', g5: '#a87020', g6: '#7a4e18',
  gr0: '#a8d65a', gr1: '#86c04a', gr2: '#7fb069', gr3: '#67a63e', gr4: '#4c8a36', gr5: '#386c2e',
  r0: '#ff9a84', r1: '#e8604c', r2: '#c23e3a', r3: '#8c2636',
  b0: '#b8d8ff', b1: '#5a90dc', b2: '#3d6cb8', b3: '#284a88',
  l0: '#e0b8f0', l1: '#a874d0', l2: '#7a4ca8', l3: '#52307c',
  s0: '#d8d0c0', s1: '#b0a898', s2: '#8a8278', s3: '#645e58',
  sky0: '#cfeeff', sky1: '#a8e4f0', sky2: '#8cc8e8', snow: '#f4f8ff', snow2: '#d4e2f0',
  shade: 'rgba(30,26,20,0.26)', veil: 'rgba(42,28,30,0.62)',
};
export const N = (c) => parseInt(String(c).slice(1), 16);   // '#rrggbb' → heltal för ARK.Pix

export const cv = document.getElementById('game');
export const ctx = cv.getContext('2d');
// V: logisk storlek i bildpunkter, K = skärmpixlar (CSS) per bildpunkt, säkra marginaler och innehållskolumnen
export const V = { W: 196, H: 420, K: 2, top: 0, bot: 0, cx: 0, cw: 196 };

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
  const iw = window.innerWidth, ih = window.innerHeight;
  const K = Math.min(iw, ih) >= 700 ? 3 : 2;      // iPad: 3×3, telefon: 2×2 (alltid heltal)
  V.K = K; V.W = Math.ceil(iw / K); V.H = Math.ceil(ih / K);
  cv.width = V.W; cv.height = V.H;
  cv.style.width = (V.W * K) + 'px'; cv.style.height = (V.H * K) + 'px';
  ctx.imageSmoothingEnabled = false;
  const ins = insets();
  let top = ins.top, bot = ins.bot;
  const native = !!window.Capacitor?.isNativePlatform?.();
  if (native && top === 0 && ih / iw > 2) { top = 50; bot = 30; }
  const q = new URLSearchParams(location.search);
  if (q.has('notch')) { top = 59; bot = 34; }
  V.top = Math.ceil(top / K); V.bot = Math.ceil(bot / K);
  V.cw = Math.min(V.W, 240); V.cx = Math.floor((V.W - V.cw) / 2);
}

// ---------- små hjälpare ----------
export function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
const sprites = new Map();
// en bild ritad en gång i en ARK.Pix (bildpunkter) med sel-out-kontur: key → canvas
export function art(key, w, h, draw, kontur = true) {
  let s = sprites.get(key);
  if (!s) { const P = A.Pix(w, h); draw(P); if (kontur) P.kontur(); s = P.canvas(); sprites.set(key, s); }
  return s;
}
export function blit(c, s, x, y, flip = false) {
  if (!s) return;
  if (flip) { c.save(); c.translate(Math.round(x) + s.width, Math.round(y)); c.scale(-1, 1); c.drawImage(s, 0, 0); c.restore(); } else c.drawImage(s, Math.round(x), Math.round(y));
}
// mjuk, platt markskugga (ellips i bildpunkter)
export function shadow(c, cx, cy, rx, ry, a = 0.26) {
  c.fillStyle = `rgba(30,26,20,${a})`;
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5))))); if (w > 0) c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); }
}

// ---------- ramar (9-delade i koden: kontur, ljus överkant, mörk underkant, små hörnprydnader) ----------
// 'paper' pergament, 'wood' trä, 'wax' vaxplatta, 'dark' mörk bark, 'leaf' äng, 'snow' vinter
const KIND = {
  paper: { e: PAL.ppEdge, f: PAL.pp1, l: PAL.pp0, m: PAL.pp3, d: PAL.pp2, o: PAL.pp4 },
  wood: { e: PAL.bk5, f: PAL.tr2, l: PAL.tr1, m: PAL.tr3, d: PAL.tr3, o: PAL.tr4 },
  wax: { e: PAL.g6, f: PAL.g1, l: PAL.g0, m: PAL.g4, d: PAL.g2, o: PAL.g5 },
  dark: { e: PAL.bk5, f: PAL.bk3, l: PAL.bk2, m: PAL.bk4, d: PAL.bk4, o: PAL.bk1 },
  leaf: { e: '#26421e', f: PAL.gr3, l: PAL.gr1, m: PAL.gr5, d: PAL.gr4, o: PAL.gr5 },
  snow: { e: PAL.b3, f: PAL.snow, l: '#ffffff', m: PAL.snow2, d: PAL.snow2, o: PAL.b2 },
  red: { e: PAL.r3, f: PAL.r2, l: PAL.r1, m: PAL.r3, d: PAL.r3, o: PAL.r3 },
};
export function panel(c, x, y, w, h, kind = 'paper') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const K = KIND[kind] || KIND.paper;
  rect(c, x + 1, y + h, w - 1, 2, PAL.shade);                       // skugga under
  rect(c, x + 1, y, w - 2, h, K.e); rect(c, x, y + 1, w, h - 2, K.e); // kontur med avfasade hörn
  rect(c, x + 1, y + 1, w - 2, h - 2, K.f);
  rect(c, x + 2, y + 1, w - 4, 1, K.l); rect(c, x + 1, y + 2, 1, h - 4, K.l);
  rect(c, x + 2, y + h - 2, w - 4, 1, K.m); rect(c, x + w - 2, y + 2, 1, h - 4, K.d);
  if (kind === 'wood') for (let yy = y + 6; yy < y + h - 4; yy += 6) { rect(c, x + 3, yy, w - 6, 1, K.d); rect(c, x + 3 + ((yy * 7) % Math.max(1, w - 20)), yy, 6, 1, K.l); }
  if (kind === 'wax') for (let yy = y + 5; yy < y + h - 5; yy += 8) for (let xx = x + 5 + ((yy / 8) & 1) * 5; xx < x + w - 7; xx += 10) { rect(c, xx, yy, 3, 1, K.d); rect(c, xx - 1, yy + 1, 1, 2, K.d); rect(c, xx + 3, yy + 1, 1, 2, K.d); rect(c, xx, yy + 3, 3, 1, K.d); }
  if (h >= 30 && w >= 40 && (kind === 'paper' || kind === 'wax' || kind === 'snow')) {
    const i = 4, o = K.o;
    rect(c, x + i + 3, y + i, w - 2 * i - 6, 1, K.m); rect(c, x + i + 3, y + h - 1 - i, w - 2 * i - 6, 1, K.m);
    rect(c, x + i, y + i + 3, 1, h - 2 * i - 6, K.m); rect(c, x + w - 1 - i, y + i + 3, 1, h - 2 * i - 6, K.m);
    for (const [cx, cy] of [[x + i, y + i], [x + w - 2 - i, y + i], [x + i, y + h - 2 - i], [x + w - 2 - i, y + h - 2 - i]]) rect(c, cx, cy, 2, 2, o);
  }
}

// ---------- ikoner 16×16 med sel-out ----------
const C = (s) => N(PAL[s]);
const IC = {
  honey(P) { // honungsburk med trälock och vaxetikett
    P.rect(4, 6, 9, 8, C('g3')); P.rect(4, 6, 2, 8, C('g1')); P.rect(11, 6, 2, 8, C('g4')); P.rect(4, 13, 9, 1, C('g5'));
    P.rect(3, 3, 11, 3, C('tr1')); P.rect(3, 3, 11, 1, C('tr0')); P.rect(3, 5, 11, 1, C('tr3'));
    P.rect(6, 8, 5, 4, C('pp0')); P.px(7, 9, C('g4')); P.px(9, 9, C('g4')); P.px(8, 10, C('g4')); P.px(5, 7, C('cream'));
  },
  drop(P) { for (let y = 2; y < 14; y++) { const w = y < 6 ? (y - 2) : Math.round(4.6 * Math.sqrt(Math.max(0, 1 - ((y - 10) / 4.6) ** 2))); P.rect(8 - w, y, w * 2 + 1, 1, C('g3')); }
    P.rect(5, 9, 2, 3, C('g1')); P.px(6, 8, C('cream')); P.rect(9, 12, 3, 1, C('g4')); P.rect(11, 10, 1, 2, C('g4')); },
  pollen(P) { P.ellips(6, 9, 4, 4, C('g3')); P.ellips(11, 7, 3, 3, C('r1')); P.ellips(6, 9, 2, 2, C('g2')); P.px(5, 7, C('g0')); P.px(10, 5, C('r0'));
    [[4, 11], [8, 10], [6, 12], [12, 9]].forEach(([x, y]) => P.px(x, y, C('g4'))); P.px(11, 9, C('r2')); },
  wax(P) { P.rect(2, 6, 12, 7, C('g1')); P.rect(2, 6, 12, 1, C('cream')); P.rect(2, 12, 12, 1, C('g4')); P.rect(13, 6, 1, 7, C('g2'));
    P.rect(4, 3, 8, 3, C('g0')); P.rect(4, 3, 8, 1, C('cream')); P.px(11, 5, C('g2'));
    for (const x of [4, 8, 12]) { P.px(x - 1, 8, C('g4')); P.px(x, 9, C('g4')); P.px(x - 1, 10, C('g4')); } },
  bee(P) { P.ellips(8, 9, 5, 4, C('g2')); P.rect(6, 5, 2, 8, C('bk4')); P.rect(10, 5, 2, 8, C('bk4')); P.ellips(3, 9, 2, 2, C('bk4'));
    P.ellips(9, 4, 3, 2, C('cream')); P.ellips(6, 4, 2, 2, C('b0')); P.px(4, 7, C('g0')); P.px(2, 8, C('cream')); P.px(14, 9, C('bk4')); },
  crown(P) { P.rect(2, 7, 12, 6, C('g2')); P.rect(2, 12, 12, 1, C('g5')); P.rect(2, 7, 12, 1, C('g0'));
    for (const x of [2, 7, 12]) { P.rect(x, 4, 2, 3, C('g2')); P.px(x, 3, C('g0')); }
    P.rect(7, 9, 2, 2, C('r1')); P.px(7, 9, C('r0')); P.px(4, 10, C('b1')); P.px(11, 10, C('b1')); },
  jar(P) { P.rect(3, 5, 10, 10, C('g3')); P.rect(3, 5, 2, 10, C('g1')); P.rect(11, 5, 2, 10, C('g4')); P.rect(3, 14, 10, 1, C('g5'));
    P.rect(2, 2, 12, 3, C('r1')); P.rect(2, 2, 12, 1, C('r0')); P.rect(2, 4, 12, 1, C('r2')); P.rect(6, 7, 4, 5, C('pp0')); P.rect(7, 9, 2, 1, C('g4')); },
  snow(P) { const c = C('b0'), d = C('b1'); P.linje(8, 1, 8, 14, c); P.linje(2, 4, 14, 11, c); P.linje(2, 11, 14, 4, c);
    P.px(8, 7, 0xffffff); P.px(8, 8, 0xffffff); [[6, 2], [10, 2], [6, 13], [10, 13]].forEach(([x, y]) => P.px(x, y, d)); },
  wing(P) { P.ellips(8, 7, 6, 4, C('b0')); P.ellips(7, 7, 4, 2, 0xffffff); P.linje(3, 9, 13, 5, C('b1')); P.rect(2, 10, 3, 2, C('bk4')); },
  gift(P) { P.rect(2, 6, 12, 8, C('r1')); P.rect(2, 6, 12, 1, C('r0')); P.rect(2, 13, 12, 1, C('r2')); P.rect(7, 6, 2, 8, C('g2'));
    P.rect(2, 5, 12, 2, C('r2')); P.rect(7, 5, 2, 2, C('g3')); P.rect(4, 2, 3, 3, C('g2')); P.rect(9, 2, 3, 3, C('g2')); P.px(4, 2, C('g0')); P.px(9, 2, C('g0')); },
  shop(P) { // korg med honungsburk
    P.rect(2, 8, 12, 6, C('tr1')); for (let x = 3; x < 14; x += 2) P.rect(x, 9, 1, 4, C('tr3')); P.rect(2, 8, 12, 1, C('tr0')); P.rect(2, 13, 12, 1, C('tr3'));
    P.linje(3, 8, 5, 3, C('tr2')); P.linje(12, 8, 10, 3, C('tr2')); P.rect(5, 3, 6, 1, C('tr2'));
    P.rect(6, 5, 4, 3, C('g3')); P.px(6, 5, C('g1')); },
  friends(P) { P.ellips(5, 8, 3, 3, C('g2')); P.rect(4, 5, 1, 6, C('bk4')); P.ellips(11, 9, 3, 3, C('g3')); P.rect(12, 6, 1, 6, C('bk4'));
    P.px(5, 4, C('cream')); P.px(11, 5, C('cream')); P.rect(7, 12, 2, 2, C('r1')); P.px(7, 12, C('r0')); },
  gear(P) { P.ellips(8, 8, 6, 6, C('s1')); for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) P.rect(x, y, 2, 2, C('s1'));
    P.ellips(7, 7, 3, 3, C('s0')); P.ellips(8, 8, 2, 2, C('s3')); P.px(8, 8, C('s3')); },
  close(P) { for (let i = 0; i < 10; i++) { P.rect(3 + i, 3 + i, 2, 2, C('r1')); P.rect(12 - i, 3 + i, 2, 2, C('r1')); } P.px(3, 3, C('r0')); },
  check(P) { P.linje(2, 8, 6, 12, C('gr1')); P.linje(3, 8, 7, 12, C('gr1')); P.linje(6, 12, 13, 3, C('gr1')); P.linje(7, 12, 14, 3, C('gr3')); },
  lock(P) { P.rect(3, 7, 10, 7, C('g3')); P.rect(3, 7, 10, 1, C('g1')); P.rect(3, 13, 10, 1, C('g5')); P.rect(5, 2, 6, 1, C('s1')); P.rect(4, 3, 1, 4, C('s1')); P.rect(11, 3, 1, 4, C('s2')); P.rect(7, 9, 2, 3, C('bk4')); },
  play(P) { for (let y = 2; y < 14; y++) { const w = 7 - Math.abs(y - 8) * 1.1; P.rect(4, y, Math.max(1, Math.round(w * 1.4)), 1, C('gr1')); } P.rect(4, 3, 1, 10, C('gr0')); },
  star(P) { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.8 : 6.6; pts.push([8 + Math.cos(a) * r, 8.4 + Math.sin(a) * r]); }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let ins = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi) ins = !ins; } if (ins) P.px(x, y, y < 7 ? C('g1') : x > 9 ? C('g4') : C('g2')); } },
  flame(P) { P.ellips(8, 10, 5, 4, C('r1')); P.ellips(8, 7, 3, 5, C('r1')); P.px(8, 1, C('r1')); P.ellips(8, 11, 3, 3, C('g2')); P.ellips(8, 12, 1, 1, C('g0')); P.px(6, 6, C('r0')); },
  music(P) { P.rect(6, 2, 7, 2, C('tr3')); P.rect(6, 2, 1, 10, C('tr3')); P.rect(12, 2, 1, 9, C('tr3')); P.ellips(4, 12, 2, 2, C('tr3')); P.ellips(10, 11, 2, 2, C('tr3')); P.px(3, 11, C('tr1')); P.px(9, 10, C('tr1')); },
  sound(P) { P.rect(2, 6, 3, 5, C('tr3')); for (let i = 0; i < 4; i++) P.rect(5 + i, 5 - i, 1, 7 + i * 2, C('tr3')); P.rect(11, 6, 1, 5, C('tr2')); P.rect(13, 4, 1, 9, C('tr2')); P.px(3, 7, C('tr1')); },
  info(P) { P.ellips(8, 8, 6, 6, C('b1')); P.ellips(7, 7, 4, 4, C('b1')); P.px(5, 4, C('b0')); P.rect(7, 4, 2, 2, C('cream')); P.rect(7, 7, 2, 5, C('cream')); },
  back(P) { P.rect(5, 7, 9, 3, C('tr3')); for (let i = 0; i < 5; i++) P.rect(2 + i, 8 - i, 1, 1 + i * 2, C('tr3')); P.rect(5, 7, 9, 1, C('tr1')); },
  more(P) { for (const [x, y, c] of [[2, 2, 'g3'], [9, 2, 'r1'], [2, 9, 'gr1'], [9, 9, 'b1']]) { P.rect(x, y, 5, 5, C(c)); P.px(x, y, 0xfff8ec); } },
  share(P) { P.rect(3, 8, 10, 6, C('tr1')); P.rect(5, 8, 6, 4, C('tr0')); P.rect(3, 13, 10, 1, C('tr3')); P.rect(7, 2, 2, 9, C('gr3')); for (let i = 0; i < 4; i++) P.rect(8 - i, 2 + i, 1 + i * 2 - (i ? 0 : 0), 1, C('gr3')); P.px(7, 2, C('gr0')); },
  flower(P) { for (const [x, y] of [[8, 3], [12, 7], [8, 11], [4, 7], [11, 4], [11, 10], [5, 10], [5, 4]]) P.ellips(x, y, 2, 2, C('cream'));
    P.ellips(8, 7, 2, 2, C('g3')); P.px(7, 6, C('g0')); P.rect(8, 12, 1, 4, C('gr3')); },
  build(P) { // hex med plus
    for (let y = 2; y < 15; y++) { const d = Math.abs(y - 8), w = Math.round(6 - d * 0.55); P.rect(8 - w, y, w * 2, 1, C('g2')); }
    for (let y = 4; y < 13; y++) { const d = Math.abs(y - 8), w = Math.round(4 - d * 0.55); P.rect(8 - w, y, w * 2, 1, C('g4')); }
    P.rect(7, 5, 2, 7, C('cream')); P.rect(5, 7, 6, 2, C('cream')); },
  meadow(P) { P.rect(1, 10, 14, 4, C('gr3')); P.rect(1, 10, 14, 1, C('gr1')); for (const [x, y, c] of [[4, 6, 'r1'], [9, 4, 'cream'], [13, 7, 'l1']]) { P.rect(x, y + 2, 1, 10 - y, C('gr4')); P.ellips(x, y, 2, 2, C(c)); P.px(x, y, C('g2')); } },
  spring(P) { for (const [x, y] of [[8, 3], [12, 7], [8, 11], [4, 7]]) P.ellips(x, y, 3, 3, C('r0')); P.ellips(8, 7, 2, 2, C('g2')); P.px(6, 3, 0xfff8ec); },
  summer(P) { P.ellips(8, 8, 4, 4, C('g2')); P.ellips(7, 7, 2, 2, C('g0')); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.px(Math.round(8 + Math.cos(a) * 6.5), Math.round(8 + Math.sin(a) * 6.5), C('g3')); P.px(Math.round(8 + Math.cos(a) * 5.5), Math.round(8 + Math.sin(a) * 5.5), C('g3')); } },
  autumn(P) { P.ellips(8, 7, 5, 5, C('r1')); P.ellips(6, 6, 3, 3, C('g3')); P.linje(4, 12, 12, 3, C('r2')); P.linje(3, 14, 5, 11, C('tr3')); P.px(6, 4, C('g0')); },
  winter(P) { IC.snow(P); },
  key(P) { P.ellips(5, 5, 3, 3, C('g2')); P.rect(4, 4, 2, 2, C('g5')); P.rect(7, 7, 7, 2, C('g3')); P.rect(11, 9, 1, 3, C('g4')); P.rect(13, 9, 1, 2, C('g4')); P.px(4, 3, C('g0')); },
  clock(P) { P.ellips(8, 8, 6, 6, C('pp0')); P.rect(8, 4, 1, 5, C('tr4')); P.rect(8, 8, 3, 1, C('tr4')); P.px(6, 4, 0xffffff); },
  book(P) { P.rect(1, 4, 14, 9, C('tr2')); P.rect(2, 3, 6, 9, C('pp0')); P.rect(8, 3, 6, 9, C('pp1')); P.rect(7, 3, 2, 10, C('tr3'));
    for (const y of [5, 7, 9]) { P.rect(3, y, 4, 1, C('pp3')); P.rect(9, y, 4, 1, C('pp3')); } P.rect(10, 11, 2, 4, C('r1')); },
  hive(P) { // liten kupa (hexkaka)
    for (const [x, y, c] of [[5, 4, 'g2'], [11, 4, 'g3'], [8, 8, 'g2'], [2, 8, 'g3'], [14, 8, 'g2'], [5, 12, 'g3'], [11, 12, 'g2']]) { P.rect(x - 2, y - 2, 4, 4, C(c)); P.px(x - 2, y - 2, C('g0')); }
  },
  up(P) { for (let i = 0; i < 6; i++) P.rect(8 - i, 3 + i, 1 + i * 2, 1, C('gr1')); P.rect(6, 9, 4, 5, C('gr1')); P.rect(6, 9, 1, 5, C('gr0')); },
  minus(P) { P.rect(3, 7, 10, 3, C('tr3')); P.rect(3, 7, 10, 1, C('tr1')); },
  plus(P) { P.rect(3, 7, 10, 3, C('gr3')); P.rect(7, 3, 3, 10, C('gr3')); P.rect(3, 7, 10, 1, C('gr1')); P.rect(7, 3, 1, 10, C('gr1')); },
  trash(P) { P.rect(4, 5, 8, 9, C('s1')); P.rect(3, 3, 10, 2, C('s2')); P.rect(6, 2, 4, 1, C('s2')); for (const x of [6, 8, 10]) P.rect(x, 7, 1, 5, C('s3')); P.rect(4, 5, 1, 9, C('s0')); },
};
export const hasIcon = (n) => !!IC[n];
// icon(c, namn, x, y) – färgerna sitter i ikonen; ett fjärde 'dim' gör den blek (låst/avstängt)
export function icon(c, name, x, y, dim = false) {
  if (!IC[name]) { rect(c, x + 4, y + 4, 8, 8, PAL.pp3); return; }
  const s = art('ic:' + name, 16, 16, (P) => IC[name](P));
  if (dim === true || dim === 'dim') { c.save(); c.globalAlpha = 0.45; blit(c, s, x, y); c.restore(); } else blit(c, s, x, y);
}
// liten ikon 8×8 (räknare i HUD): skalas inte, ritas egen
const IC8 = {
  honey(P) { P.rect(2, 3, 4, 4, C('g3')); P.rect(2, 3, 1, 4, C('g1')); P.rect(1, 1, 6, 2, C('tr1')); P.rect(1, 1, 6, 1, C('tr0')); },
  pollen(P) { P.ellips(3, 4, 2, 2, C('g3')); P.ellips(5, 3, 1, 1, C('r1')); P.px(2, 3, C('g0')); },
  wax(P) { P.rect(1, 3, 6, 4, C('g1')); P.rect(1, 3, 6, 1, C('cream')); P.rect(2, 1, 4, 2, C('g0')); P.px(3, 5, C('g4')); },
  bee(P) { P.ellips(4, 4, 3, 2, C('g2')); P.rect(3, 2, 1, 5, C('bk4')); P.rect(5, 2, 1, 5, C('bk4')); P.rect(3, 1, 3, 1, C('cream')); },
};
export function icon8(c, name, x, y) { const s = art('ic8:' + name, 8, 8, (P) => IC8[name](P)); blit(c, s, x, y); }
export { text };
