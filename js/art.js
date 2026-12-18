// Combhollow Hive – motiven, ritade bildpunkt för bildpunkt i ARK.Pix (Drömgården-stilen):
// vaxkakan (alla celler ritas i en buffert och får en gemensam sel-out-kontur), bina, drottningen, äppelträdet i
// genomskärning med årstiderna, blommorna och ängens rutor. Allt cachas; kakan ritas om bara när den ändras.
import { PAL, N, art, blit, rect, shadow, V } from './gfx.js';
import { CELLS, GRID_W, GRID_H, BUILD_TIME } from './data.js';

const A = window.ARK;
const c = (s) => N(PAL[s]);

// ---------- hexgeometrin: platta hexagoner 20×18, kolumnsteg 15, radsteg 18, udda kolumner 9 ned ----------
export const HEX = { w: 20, h: 18, dx: 15, dy: 18, odd: 9 };
export const COMB_W = (GRID_W - 1) * HEX.dx + HEX.w + 2, COMB_H = (GRID_H - 1) * HEX.dy + HEX.odd + HEX.h + 2;
export const cellXY = (q, r) => ({ x: 1 + q * HEX.dx, y: 1 + r * HEX.dy + (q & 1) * HEX.odd });
// är bildpunkten (x, y) i hexagonen som börjar i (ox, oy)? inset = hur långt in från kanten
function inHex(x, y, ox, oy, inset = 0) {
  const dy = Math.abs(y + 0.5 - (oy + 9)), dx = Math.abs(x + 0.5 - (ox + 10));
  const b = 9 - inset, a = 10 - inset * 1.15;
  return dy <= b && dx <= a - dy * (a / 2) / b;
}
function eachHex(ox, oy, inset, fn) { for (let y = oy; y < oy + 18; y++) for (let x = ox; x < ox + 20; x++) if (inHex(x, y, ox, oy, inset)) fn(x, y); }

// ---------- en cell ----------
const SKIN_PAL = {
  gold: [c('g0'), c('g2'), c('g3'), c('g4')],
  rose: [0xffe8e4, 0xf6c0bc, 0xe2949a, 0xb4646e],
  heather: [c('l0'), c('l1'), c('l2'), c('l3')],
  moon: [0xf4f8ff, 0xd4e2f0, 0xa8bcd4, 0x7088a8],
};
// v: { k, lvl, b (byggtid), fill (0–1 honung), brood (0–1), frame (0/1), gold }
function drawCell(P, ox, oy, v) {
  const gold = v.gold;
  // vaxets färg (p6): gold = Hela trädet, rose/heather/moon = köpen; true räknas som guld (äldre anrop)
  const W = SKIN_PAL[gold === true ? 'gold' : gold] || [c('cream'), c('g1'), c('g2'), c('g4')];
  const done = v.b >= BUILD_TIME, prog = Math.min(1, v.b / BUILD_TIME);
  // väggen: ljus uppe till vänster, mörk nere till höger
  eachHex(ox, oy, 0, (x, y) => {
    if (inHex(x, y, ox, oy, 2)) return;
    if (!done) { const a = (Math.atan2(y - oy - 9, x - ox - 10) + Math.PI) / (2 * Math.PI); if (a > prog) return; }
    const lx = x - ox - 10, ly = y - oy - 9, t = lx * 0.6 + ly;
    P.px(x, y, t < -5 ? W[0] : t < 1 ? W[1] : t < 6 ? W[2] : W[3]);
  });
  const ins = (fn) => eachHex(ox, oy, 2, fn);
  if (!done) { ins((x, y) => P.px(x, y, (x + y) % 4 === 0 && A.hash(x, y, 3) < prog ? c('g2') : c('g6'))); return; }
  const cx = ox + 10, cy = oy + 9, k = v.k;
  if (k === 'HO' || k === 'LJ') {
    const H = k === 'LJ' ? [c('l1'), c('l2'), 0x6a3a5a, c('l3')] : [c('g0'), c('g3'), c('g4'), c('g5')];
    const lvlY = oy + 16 - Math.round(13 * (v.fill ?? 0.5));
    ins((x, y) => {
      if (v.fill >= 0.98) { P.px(x, y, ((x * 3 + y * 5) % 7 === 0) ? c('g1') : y < cy - 2 ? c('cream') : c('pp1')); return; }   // fullt: vaxlock
      if (y < lvlY) { P.px(x, y, c('g6')); return; }
      P.px(x, y, y === lvlY ? H[0] : x < cx - 3 ? H[1] : x > cx + 3 ? H[3] : H[2]);
    });
    if (v.fill < 0.98 && v.fill > 0.15) { P.px(cx - 4, lvlY + 2, c('cream')); P.px(cx - 4, lvlY + 3, H[0]); }
  } else if (k === 'PO') {
    ins((x, y) => P.px(x, y, c('g6')));
    const cols = [c('g3'), c('r1'), c('g2'), 0xd87a30, c('l1'), c('g4')];
    for (let i = 0; i < 26; i++) { const x = ox + 4 + Math.floor(A.hash(i, 1, ox) * 12), y = oy + 4 + Math.floor(A.hash(i, 2, oy) * 10); if (inHex(x, y, ox, oy, 3)) { const col = cols[i % cols.length]; P.px(x, y, col); P.px(x + 1, y, A.mul(col, 0.8)); P.px(x, y + 1, A.mul(col, 0.7)); } }
  } else if (k === 'BA') {
    ins((x, y) => P.px(x, y, y < cy - 3 ? c('pp1') : c('pp2')));
    if ((v.brood ?? 0) > 0.75) { ins((x, y) => { if (inHex(x, y, ox, oy, 3.5)) P.px(x, y, x + y < cx + cy - 4 ? c('tr0') : x + y > cx + cy + 4 ? c('tr2') : c('tr1')); }); }
    else { // larven: en vit C, vickar
      const f = v.frame ? 1 : 0;
      P.ellips(cx, cy + 1, 4, 3, c('cream')); P.ellips(cx + 1, cy + 1, 2, 1, c('pp1'));
      P.px(cx - 4 + f, cy - 1, c('cream')); P.px(cx - 3 + f, cy - 2, c('cream'));
      for (const xx of [-2, 0, 2]) P.px(cx + xx, cy + 3, c('cream3'));
      P.px(cx - 3 + f, cy - 1, c('tr3'));
    }
  } else if (k === 'VA') {
    ins((x, y) => P.px(x, y, y < cy ? c('pp0') : c('pp1')));
    for (const [x, y, w] of [[-5, 2, 4], [1, 2, 5], [-2, -1, 5], [-4, -4, 3], [2, -4, 3]]) { P.rect(cx + x, cy + y, w, 2, c('g1')); P.rect(cx + x, cy + y, w, 1, c('cream')); P.px(cx + x + w - 1, cy + y + 1, c('g2')); }
  } else if (k === 'DR') {
    ins((x, y) => P.px(x, y, y < cy - 2 ? c('r2') : y < cy + 3 ? c('r3') : 0x5c1a28));
    ins((x, y) => { if (!inHex(x, y, ox, oy, 3)) P.px(x, y, c('g3')); });
  } else if (k === 'PR') {
    ins((x, y) => P.px(x, y, A.hash(x, y, 9) < 0.15 ? c('r2') : (x + y) % 5 === 0 ? c('tr2') : c('tr3')));
    P.px(cx - 3, cy - 3, c('tr0')); P.px(cx + 2, cy + 1, c('tr0')); P.px(cx - 1, cy + 3, c('r1'));
  } else if (k === 'KG') {
    ins((x, y) => P.px(x, y, c('pp2')));
    P.ellips(cx, cy + 1, 5, 4, c('cream')); P.ellips(cx - 1, cy, 3, 2, 0xffffff); P.px(cx - 2, cy - 2, 0xffffff); P.px(cx + 3, cy + 3, c('cream3'));
  }
  // nivå 2 och 3: små vaxpärlor överst
  for (let i = 1; i < (v.lvl | 0); i++) { const x = cx - 3 + (i - 1) * 6; P.rect(x, oy + 1, 2, 1, gold ? c('cream') : c('g3')); P.px(x, oy + 1, 0xffffff); }
}

// hela kakan i en buffert: list = [{ q, r, k, lvl, b, fill, brood, frame }]
export function combCanvas(sig, list, gold) {
  return art('comb:' + sig, COMB_W, COMB_H, (P) => { for (const v of list) { const { x, y } = cellXY(v.q, v.r); drawCell(P, x, y, { ...v, gold }); } });
}
// en fristående cell (byggmenyn, ikoner): 22×20
export function cellIcon(k, lvl = 1, gold = false) { return art(`cell:${k}:${lvl}:${gold}`, 22, 20, (P) => drawCell(P, 1, 1, { k, lvl, b: BUILD_TIME, fill: 0.7, brood: 0.2, frame: 0, gold })); }
// tom byggplats: streckad kontur och plus (ritas utan kontur, blinkar mjukt)
export function slotSprite(on) {
  return art('slot:' + on, 20, 18, (P) => {
    eachHex(0, 0, 0, (x, y) => { if (!inHex(x, y, 0, 0, 1.2) && (x + y) % 3 !== 0) P.px(x, y, on ? c('g0') : c('g3'), on ? 1 : 0.7); });
    P.rect(9, 5, 2, 8, on ? c('cream') : c('g2')); P.rect(6, 8, 8, 2, on ? c('cream') : c('g2'));
  }, false);
}
// markering runt en vald cell
export function selSprite() { return art('sel', 22, 20, (P) => { eachHex(1, 1, -1.2, (x, y) => { if (!inHex(x, y, 1, 1, 0.4)) P.px(x, y, 0xfff8ec); }); }, false); }

// ---------- bina ----------
// arbetsbi 10×8, två vingbilder; drottning 14×10 med krona
export function beeSprite(f = 0) {
  return art('bee' + f, 11, 9, (P) => {
    P.ellips(6, 5, 4, 3, c('g2')); P.rect(5, 2, 1, 7, c('bk4')); P.rect(8, 3, 1, 5, c('bk4'));
    P.ellips(2, 5, 2, 2, c('bk4')); P.px(1, 4, c('cream')); P.px(10, 5, c('bk4'));
    P.px(4, 4, c('g0'));
    if (f) { P.ellips(6, 1, 2, 1, c('cream')); P.px(5, 0, 0xffffff); } else { P.ellips(7, 2, 2, 1, c('b0')); P.px(6, 1, 0xffffff); }
  });
}
export function queenSprite(f = 0) {
  return art('queen' + f, 16, 13, (P) => {
    P.ellips(9, 8, 6, 3, c('g3')); P.rect(8, 5, 1, 7, c('bk4')); P.rect(11, 6, 1, 5, c('bk4')); P.rect(13, 7, 1, 3, c('bk4'));
    P.ellips(3, 7, 3, 3, c('bk3')); P.px(2, 6, c('cream')); P.px(1, 7, c('bk5'));
    P.px(6, 7, c('g0')); P.px(7, 6, c('g1'));
    if (f) P.ellips(9, 4, 3, 1, c('cream')); else P.ellips(10, 4, 3, 2, c('b0'));
    // kronan
    P.rect(1, 2, 5, 2, c('g2')); P.px(1, 1, c('g2')); P.px(3, 0, c('g1')); P.px(5, 1, c('g2')); P.px(3, 2, c('r1')); P.rect(1, 3, 5, 1, c('g4'));
  });
}
// liten bi-figur som flyger (används överallt): x, y = mitt
export function drawBee(cx, x, y, t, flip = false, queen = false) {
  const f = Math.floor(t * 14) % 2, s = queen ? queenSprite(f) : beeSprite(f);
  blit(cx, s, Math.round(x - s.width / 2), Math.round(y - s.height / 2), flip);
}

// ---------- äppelträdet i genomskärning (bakgrund till kupan) ----------
// cav = { x, y, w, h } kaviteten där kakan hänger; ent = { x, y } flustret. Cachas per storlek och årstid.
export function treeCanvas(W, H, cav, ent, s) {
  return art(`tree:${W}:${H}:${cav.x}:${cav.y}:${cav.w}:${cav.h}:${s}`, W, H, (P) => {
    // himmel och lövverk överst
    const sky = [[0xcfeeff, 0xa8e4f0], [0xa8e4f0, 0x8cc8e8], [0xf6e0b0, 0xe8c890], [0xd4e2f0, 0xb0c4d8]][s];
    P.rect(0, 0, W, H, sky[1]); P.rect(0, 0, W, Math.round(cav.y * 0.4), sky[0]);
    // stammen
    const tx0 = 4, tx1 = W - 4, top = Math.max(10, cav.y - 34);
    for (let y = top; y < H; y++) for (let x = tx0; x < tx1; x++) {
      const edge = Math.min(x - tx0, tx1 - 1 - x), groove = (Math.floor(x / 3) + Math.floor((y + (x * 7) % 11) / 9)) % 4 === 0;
      P.px(x, y, edge < 2 ? c('bk3') : groove ? c('bk3') : edge < 5 ? c('bk2') : x < W / 2 ? c('bk1') : c('bk2'));
    }
    for (let i = 0; i < 70; i++) { const x = tx0 + 2 + Math.floor(A.hash(i, 5) * (tx1 - tx0 - 4)), y = top + Math.floor(A.hash(i, 6) * (H - top)); P.rect(x, y, 1, 3 + Math.floor(A.hash(i, 7) * 4), A.hash(i, 8) < 0.5 ? c('bk0') : c('bk4')); }
    // kaviteten: mörkt trä med årsringar
    const cx = cav.x + cav.w / 2, cy = cav.y + cav.h / 2, rx = cav.w / 2, ry = cav.h / 2;
    for (let y = cav.y - 6; y < cav.y + cav.h + 6; y++) for (let x = cav.x - 8; x < cav.x + cav.w + 8; x++) {
      const d = Math.pow(Math.abs(x + 0.5 - cx) / (rx + 6), 2.6) + Math.pow(Math.abs(y + 0.5 - cy) / (ry + 5), 2.6);
      if (d > 1) continue;
      const ring = Math.floor(d * 9) % 2, dd = d > 0.88;
      P.px(x, y, dd ? c('bk3') : d > 0.8 ? c('bk4') : ring ? 0x34200f : 0x2e1c0d);
    }
    // inre kant: ljus nederkant (ljuset kommer uppifrån vänster: kavitetens högra/nedre kant fångar ljus)
    for (let x = Math.round(cav.x); x < cav.x + cav.w; x++) { P.px(x, cav.y + cav.h + 4, c('bk1')); }
    // flustret (ingången) med ljus
    P.ellips(ent.x, ent.y, 5, 4, c('bk5')); P.ellips(ent.x, ent.y - 1, 4, 2, 0x1a0f08); P.rect(ent.x - 5, ent.y + 4, 11, 1, c('bk0')); P.rect(ent.x - 4, ent.y - 5, 9, 1, c('bk3'));
    // grenar och löv överst
    const leaf = [[c('gr1'), c('gr3'), c('r0')], [c('gr1'), c('gr4'), c('gr0')], [c('g3'), c('r1'), c('tr1')], [0xe8eef8, 0xc8d8e8, 0xffffff]][s];
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(A.hash(i, 11) * W), y = Math.floor(A.hash(i, 12) * (top + 6)) - 4, r = 5 + Math.floor(A.hash(i, 13) * 6);
      P.ellips(x, y, r + 2, r, leaf[1]); P.ellips(x - 1, y - 1, r, r - 2, leaf[0]);
      if (s !== 3) for (let j = 0; j < 4; j++) P.px(x - r + Math.floor(A.hash(i, j) * r * 2), y - r + 2 + Math.floor(A.hash(j, i) * r * 1.5), leaf[2]);
    }
    if (s === 0) for (let i = 0; i < 18; i++) { const x = Math.floor(A.hash(i, 21) * W), y = Math.floor(A.hash(i, 22) * top); P.rect(x, y, 2, 2, 0xffd8e4); P.px(x, y, 0xffffff); }   // äppelblom
    if (s === 1) for (let i = 0; i < 6; i++) { const x = 8 + Math.floor(A.hash(i, 31) * (W - 16)), y = 4 + Math.floor(A.hash(i, 32) * Math.max(4, top - 8)); P.ellips(x, y, 2, 2, c('r1')); P.px(x - 1, y - 1, c('r0')); P.px(x, y - 3, c('gr5')); }   // små äpplen
    if (s === 2) for (let i = 0; i < 6; i++) { const x = 8 + Math.floor(A.hash(i, 31) * (W - 16)), y = 4 + Math.floor(A.hash(i, 32) * Math.max(4, top - 8)); P.ellips(x, y, 3, 3, c('r2')); P.px(x - 1, y - 1, c('r0')); P.px(x, y - 4, c('tr3')); }   // mogna äpplen
    if (s === 3) for (let x = tx0; x < tx1; x++) if (A.hash(x, 4) < 0.8) P.rect(x, top - 1, 1, 2, 0xffffff);
  }, false);
}

// ---------- kupans dekor (s5): små motiv med egen sel-out-kontur, ljus uppifrån vänster ----------
// moss_<i>: mosstuva (i = form), shelf: ticka, toad: flugsvamp, pots: hylla med tre krukor, lantern: lykta
const DSZ = { shelf: [16, 8], toad: [9, 11], pots: [44, 20], lantern: [11, 16] };
export function decorSprite(k, s = 0) {
  const [w0, h0] = DSZ[k] || [20, 10];
  return art(`decor:${k}:${s}`, w0, h0, (Q) => {
    // allt flyttas en bildpunkt in så att konturen får plats på alla sidor
    const P = { px: (x, y, v) => Q.px(x + 1, y + 1, v), rect: (x, y, w, h, v) => Q.rect(x + 1, y + 1, w, h, v), ellips: (x, y, rx, ry, v) => Q.ellips(x + 1, y + 1, rx, ry, v) };
    const snowy = s === 3;
    if (k.startsWith('moss')) {
      // en låg kulle av mossa, 14–17 breda: ljusgrön ovansida, mörk undersida, några ljusa toppar och små sporstänglar
      const i = +k.slice(5) || 0, w = [15, 13, 17][i % 3], top = (x) => Math.round(3.2 * Math.sin(Math.PI * (x + 0.5) / w) + 0.8 * Math.sin(x * 1.7 + i));
      for (let x = 0; x < w; x++) {
        const hgt = Math.max(1, 1 + top(x)), y0 = 8 - hgt;
        P.rect(x, y0, 1, hgt, x < w * 0.45 ? c('gr3') : c('gr4')); P.rect(x, 7, 1, 1, c('gr5')); P.px(x, y0, x < w * 0.6 ? c('gr1') : c('gr2'));
        if (snowy) P.px(x, y0, c('snow'));
      }
      for (let j = 0; j < 4; j++) P.px(1 + Math.floor(A.hash(i, j) * (w - 2)), 5 + (j % 2), c('gr0'));
      if (!snowy) [[3, 2], [w - 5, 3]].forEach(([x, hh]) => { P.rect(x, 7 - top(x) - hh, 1, hh, c('tr2')); P.px(x, 7 - top(x) - hh - 1, c('r1')); });
    } else if (k === 'shelf') {
      // ticka: halvskiva som växer ut ur stammen, ljus överkant, mörk undersida med gräddvit kant
      P.ellips(7, 3, 7, 3, c('tr1')); P.rect(0, 3, 15, 3, c('tr2')); P.rect(1, 1, 9, 1, c('tr0')); P.rect(0, 2, 12, 1, c('tr0'));
      P.rect(1, 4, 13, 1, c('tr3')); P.rect(1, 5, 13, 1, c('cream2')); P.px(4, 2, c('pp1')); P.px(9, 3, c('tr3'));
      if (snowy) P.rect(1, 0, 11, 1, c('snow'));
    } else if (k === 'toad') {
      // flugsvamp: röd hatt med gräddvita prickar på en ljus fot
      P.rect(3, 5, 3, 5, c('cream')); P.rect(5, 6, 1, 4, c('cream3')); P.rect(2, 9, 5, 1, c('cream2'));
      P.ellips(4, 3, 4, 3, c('r2')); P.rect(1, 1, 5, 2, c('r1')); P.rect(2, 0, 3, 1, c('r0')); P.rect(0, 5, 9, 1, c('r3'));
      P.px(2, 2, c('cream')); P.px(5, 1, c('cream')); P.px(6, 3, c('cream')); P.px(3, 4, c('cream'));
      if (snowy) P.rect(2, 0, 5, 1, c('snow'));
    } else if (k === 'pots') {
      // hylla med tre lerkrukor; blommorna byter färg, på vintern är det granris
      P.rect(0, 15, 42, 3, c('bk0')); P.rect(0, 15, 42, 1, c('tr0')); P.rect(0, 17, 42, 1, c('bk2')); P.rect(4, 18, 3, 1, c('bk3')); P.rect(35, 18, 3, 1, c('bk3'));
      const fl = snowy ? [[c('gr5'), c('gr4')], [c('gr5'), c('gr4')], [c('gr5'), c('gr4')]] : [[c('r1'), c('r0')], [c('l1'), c('l0')], [c('g3'), c('g1')]];
      [3, 17, 31].forEach((x, i) => {
        P.rect(x + 1, 8, 8, 7, c('tr2')); P.rect(x, 7, 10, 2, c('tr1')); P.rect(x, 7, 4, 1, c('tr0')); P.rect(x + 7, 9, 2, 6, c('tr3')); P.rect(x + 2, 11, 2, 2, c('tr1'));
        P.rect(x + 4, 3, 1, 4, c('gr4')); P.rect(x + 2, 4, 2, 1, c('gr3')); P.rect(x + 6, 5, 2, 1, c('gr3'));
        P.ellips(x + 4, 1, 2, 1, fl[i][0]); P.px(x + 3, 0, fl[i][1]); P.px(x + 4, 1, snowy ? fl[i][1] : c('g2'));
        P.ellips(x + 7, 3, 1, 1, fl[i][0]); P.px(x + 7, 2, fl[i][1]);
        if (snowy) P.rect(x, 6, 10, 1, c('snow'));
      });
    } else if (k === 'lantern') {
      // lykta: mörk ram, varmt glas med ljus kärna (ljusskenet ritas runt i screens.js)
      P.rect(3, 0, 3, 1, c('bk4')); P.rect(2, 1, 5, 1, c('bk5')); P.rect(0, 2, 9, 2, c('bk4')); P.rect(1, 2, 3, 1, c('bk2'));
      P.rect(1, 4, 7, 7, c('g2')); P.rect(2, 5, 3, 4, c('g0')); P.rect(3, 6, 1, 2, c('cream')); P.rect(6, 7, 1, 4, c('g4'));
      P.rect(4, 4, 1, 7, c('bk4')); P.rect(1, 7, 7, 1, c('bk4'));
      P.rect(0, 11, 9, 2, c('bk4')); P.rect(3, 13, 3, 1, c('bk5'));
      if (snowy) P.rect(1, 1, 7, 1, c('snow'));
    }
  });
}

// ---------- blommorna (ängen) ----------
// varje blomma ~7×12 med stjälk; wilt = utblommad (brun, hängande)
const FL = {
  dandelion: (P, x, y) => { P.ellips(x, y, 3, 3, c('g2')); P.ellips(x, y, 1, 1, c('g3')); P.px(x - 1, y - 2, c('g0')); },
  blossom: (P, x, y) => { P.linje(x - 3, y + 2, x + 3, y - 1, c('tr3')); for (const [dx, dy] of [[-2, 0], [2, -2], [0, 2]]) { P.ellips(x + dx, y + dy, 2, 2, 0xffd8e4); P.px(x + dx, y + dy, c('g2')); } },
  whiteclover: (P, x, y) => { P.ellips(x, y, 3, 3, c('cream')); P.px(x - 1, y - 1, 0xffffff); P.px(x + 1, y + 2, c('cream3')); P.px(x - 3, y + 3, c('gr4')); },
  redclover: (P, x, y) => { P.ellips(x, y, 3, 3, 0xd8608c); P.px(x - 1, y - 1, 0xf0a0c0); P.px(x + 1, y + 1, 0xa83a64); },
  cornflower: (P, x, y) => { for (const [dx, dy] of [[0, -2], [2, 0], [0, 2], [-2, 0], [2, -2], [-2, 2]]) P.px(x + dx, y + dy, c('b1')); P.ellips(x, y, 1, 1, c('b2')); P.px(x - 2, y - 2, c('b0')); },
  crocus: (P, x, y) => { P.rect(x - 1, y - 3, 3, 5, c('l1')); P.px(x - 2, y - 2, c('l1')); P.px(x + 2, y - 2, c('l2')); P.px(x - 1, y - 3, c('l0')); P.px(x, y - 1, c('g2')); },
  linden: (P, x, y) => { P.ellips(x, y, 3, 2, c('gr3')); for (const [dx, dy] of [[-1, 2], [1, 3], [0, 4]]) P.px(x + dx, y + dy, c('g1')); P.px(x - 2, y - 1, c('gr1')); },
  willow: (P, x, y) => { P.rect(x - 1, y - 2, 2, 5, c('g2')); P.px(x - 1, y - 2, c('g0')); P.px(x + 1, y + 1, c('g4')); P.px(x + 2, y - 3, c('tr3')); },
  raspberry: (P, x, y) => { P.ellips(x - 1, y, 2, 2, c('cream')); P.ellips(x + 2, y + 2, 1, 1, c('r1')); P.px(x + 2, y + 1, c('r0')); P.px(x - 1, y, c('g2')); },
  heather: (P, x, y) => { for (let i = 0; i < 5; i++) { P.px(x + (i % 2), y - i, c('l1')); P.px(x - 1 + (i % 2), y - i, i < 2 ? c('l2') : c('l0')); } },
  bilberry: (P, x, y) => { P.ellips(x, y, 2, 1, c('gr3')); P.ellips(x + 1, y + 2, 1, 1, c('b2')); P.px(x - 1, y + 1, 0xf0a0b8); P.px(x + 1, y + 1, c('b1')); },
  thyme: (P, x, y) => { for (const [dx, dy] of [[0, 0], [-1, 1], [1, 1], [0, -1], [-2, 0], [2, 0]]) P.px(x + dx, y + dy, (dx + dy) % 2 ? c('l1') : c('l0')); P.px(x, y + 2, c('gr4')); },
};
export function flowerSprite(kind, wilt = false, v = 0) {
  return art(`fl:${kind}:${wilt}:${v}`, 9, 14, (P) => {
    const sway = v % 2;
    P.linje(4, 13, 4 + (wilt ? 2 : sway), wilt ? 7 : 5, wilt ? c('tr2') : c('gr4'));
    P.px(3, 10, wilt ? c('tr2') : c('gr3')); P.px(2, 9, wilt ? c('tr2') : c('gr3')); P.px(5, 11, wilt ? c('tr3') : c('gr3')); P.px(6, 10, wilt ? c('tr3') : c('gr3'));
    if (wilt) { P.ellips(6, 7, 1, 1, c('tr3')); P.px(7, 8, c('tr2')); return; }
    FL[kind]?.(P, 4 + sway, 4);
  });
}
// en remsa äng med blommor för en blomruta (kort i ängsvyn): w×h, deterministisk
export function patchCanvas(id, kind, w, h, wilt, s) {
  return art(`patch:${id}:${w}:${h}:${wilt}:${s}`, w, h, (P) => {
    const G = s === 2 ? [0xc8c060, 0xa8a848, 0x8c9040, 0x6c7838] : [c('gr0'), c('gr1'), c('gr3'), c('gr4')];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.px(x, y, y < 2 ? G[0] : A.hash(x >> 1, y >> 1, 7) < 0.08 ? G[2] : G[1]);
    for (let i = 0; i < w * h / 40; i++) { const x = Math.floor(A.hash(i, 1, w) * w), y = 2 + Math.floor(A.hash(i, 2, h) * (h - 3)); P.px(x, y, G[3]); P.px(x + 1, y - 1, G[2]); }
  }, false);
}
// blommornas huvuden (samma platser som drawFlowers ritar dem): bina landar där (rapporten 18 dec, a6)
export function flowerSpots(id, x, y, w, h) {
  const n = Math.max(6, Math.floor(w / 9)), out = [];
  for (let i = 0; i < n; i++) out.push({ x: x + 2 + Math.floor(A.hash(i, 3, id.length) * (w - 12)) + 4, y: y + 3 + Math.floor(A.hash(i, 4, id.length * 3) * (h - 18)) + 1 });
  return out;
}
export function drawFlowers(cx, id, kind, x, y, w, h, wilt, t) {
  const n = Math.max(6, Math.floor(w / 9));
  for (let i = 0; i < n; i++) {
    const fx = x + 2 + Math.floor(A.hash(i, 3, id.length) * (w - 12)), fy = y + 3 + Math.floor(A.hash(i, 4, id.length * 3) * (h - 18));
    const sway = (Math.floor(t * 1.6 + i) % 4 === 0) ? 1 : 0;
    shadow(cx, fx + 4, fy + 13, 3, 1, 0.2);
    blit(cx, flowerSprite(kind, wilt, sway), fx, fy);
  }
}

// ---------- snö (vinterrutan) ----------
export function snow(cx, x, y, w, h, t, n = 40) {
  for (let i = 0; i < n; i++) {
    const sx = x + ((A.hash(i, 1) * w + Math.sin(t + i) * 6 + t * 4) % w + w) % w, sy = y + ((A.hash(i, 2) * h + t * (12 + A.hash(i, 3) * 14)) % h);
    rect(cx, sx, sy, A.hash(i, 4) < 0.3 ? 2 : 1, A.hash(i, 4) < 0.3 ? 2 : 1, '#ffffff');
  }
}
// fallande löv (hösten)
export function leaves(cx, x, y, w, h, t, n = 10) {
  for (let i = 0; i < n; i++) {
    const sx = x + ((A.hash(i, 6) * w + Math.sin(t * 1.3 + i) * 10) % w + w) % w, sy = y + ((A.hash(i, 7) * h + t * (10 + A.hash(i, 8) * 8)) % h);
    rect(cx, sx, sy, 2, 1, i % 3 ? PAL.r1 : PAL.g3); rect(cx, sx + 1, sy + 1, 1, 1, PAL.r2);
  }
}
void V;
