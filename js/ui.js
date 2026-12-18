// Gränssnittets grund: tryck, rullning och knappar. Allt ritas om varje bildruta; varje knapp anmäler sin yta
// med hit(), och ett tryck går till den yta som anmäldes sist (överst). block() spärrar allt under en ruta.
import { V, PAL, rect, panel, icon } from './gfx.js';
import { text, textW, wrap, fit } from './font.js';
import { play } from './sound.js';

const P = { x: -1, y: -1, down: false, sx: 0, sy: 0, moved: false, tap: null, scrollId: null, t0: 0 };
let hits = [], barrier = 0;
const scrolls = new Map();

export function initInput(cv) {
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (V.W / r.width), y: (e.clientY - r.top) * (V.H / r.height) }; };
  cv.addEventListener('pointerdown', (e) => { const p = pos(e); Object.assign(P, { x: p.x, y: p.y, sx: p.x, sy: p.y, down: true, moved: false, scrollId: null, t0: performance.now() });
    for (const [id, s] of scrolls) if (s.live && p.x >= s.x && p.x < s.x + s.w && p.y >= s.y && p.y < s.y + s.h) { P.scrollId = id; s.v = 0; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ } e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => { if (!P.down) return; const p = pos(e), dy = p.y - P.y; P.x = p.x; P.y = p.y;
    if (Math.abs(p.x - P.sx) + Math.abs(p.y - P.sy) > 5) P.moved = true;
    const s = P.scrollId && scrolls.get(P.scrollId);
    if (s && P.moved) { s.off -= dy; s.v = -dy; } });
  const up = () => { if (!P.down) return; P.down = false; if (!P.moved) P.tap = { x: P.x, y: P.y }; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { P.down = false; });
}
export const pointer = P;
export function begin() { hits = []; barrier = 0; guardR = null; for (const s of scrolls.values()) s.live = false; }
// guiden (grundregel 1c): bara de här ytorna tar emot tryck denna bildruta, resten av skärmen är nedtonad
let guardR = null;
export function guard(...rs) { guardR = rs.filter(Boolean); }
// anmäl en tryckyta. → true om fingret hålls nere på den just nu (för nedtryckt utseende)
export function hit(x, y, w, h, fn, o = {}) {
  hits.push({ x, y, w, h, fn, clip: clipStack[clipStack.length - 1] || null, quiet: o.quiet });
  return P.down && !P.moved && inside(P.x, P.y, x, y, w, h);
}
const inside = (px, py, x, y, w, h) => px >= x && px < x + w && py >= y && py < y + h;
export function block() { barrier = hits.length; }
export function end() {
  const tp = P.tap; P.tap = null;
  if (window.__prov && window.__hm) window.__hm.hits = hits.slice(barrier).map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h }));
  if (window.__ch) window.__ch.guardR = guardR;   // proven (tools/dbg/guide.mjs) läser målet
  if (!tp) return;
  if (guardR && !guardR.some((r) => inside(tp.x, tp.y, r.x, r.y, r.w, r.h))) return;
  for (let i = hits.length - 1; i >= barrier; i--) {
    const h = hits[i];
    if (!inside(tp.x, tp.y, h.x, h.y, h.w, h.h)) continue;
    if (h.clip && !inside(tp.x, tp.y, h.clip.x, h.clip.y, h.clip.w, h.clip.h)) continue;
    if (!h.quiet) play('klick');
    h.fn?.(tp);
    return;
  }
}
// rullyta: → förskjutning i y. Anropa endScroll() efteråt.
const clipStack = [];
export function scroll(c, id, x, y, w, h, contentH) {
  let s = scrolls.get(id);
  if (!s) { s = { off: 0, v: 0 }; scrolls.set(id, s); }
  Object.assign(s, { x, y, w, h, live: true });
  const max = Math.max(0, contentH - h);
  if (!(P.down && P.scrollId === id)) { s.off += s.v; s.v *= 0.92; if (Math.abs(s.v) < 0.1) s.v = 0; }
  s.off = Math.max(0, Math.min(max, s.off));
  c.save(); c.beginPath(); c.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); c.clip();
  clipStack.push({ x, y, w, h });
  if (max > 0) { const bh = Math.max(8, Math.round(h * h / contentH)); rect(c, x + w - 2, y + Math.round((h - bh) * s.off / max), 2, bh, 'rgba(124,74,42,0.6)'); }
  return Math.round(s.off);
}
export function endScroll(c) { clipStack.pop(); c.restore(); }
export function resetScroll(id) { scrolls.delete(id); }
export function scrollTo(id, off) { const s = scrolls.get(id) || { off: 0, v: 0 }; s.off = off; scrolls.set(id, s); }

// knappar i kupans stil: rundade plattor med en «läpp» (mörkare underkant) som försvinner när man trycker.
// kind: 'honey' (vax/honung), 'leaf' (äng, det viktigaste), 'wood', 'paper', 'red', 'dark' (avstängd). o: { kind, icon, disabled, dot, quiet }
const KINDS = {
  honey: { e: PAL.g6, f: PAL.g2, l: PAL.g0, m: PAL.g4, ink: PAL.bk5 },
  leaf: { e: '#26421e', f: PAL.gr3, l: PAL.gr1, m: PAL.gr5, ink: PAL.cream },
  wood: { e: PAL.bk5, f: PAL.tr1, l: PAL.tr0, m: PAL.tr3, ink: PAL.cream },
  paper: { e: PAL.ppEdge, f: PAL.pp1, l: PAL.pp0, m: PAL.pp3, ink: PAL.bk4 },
  red: { e: PAL.r3, f: PAL.r1, l: PAL.r0, m: PAL.r2, ink: PAL.cream },
  dark: { e: PAL.bk5, f: PAL.bk3, l: PAL.bk2, m: PAL.bk4, ink: PAL.pp3 },
};
export function plate(c, x, y, w, h, K, down) {
  const lip = down ? 0 : 2, dy = down ? 2 : 0;
  rect(c, x + 1, y + h, w - 2, 1, PAL.shade);
  rect(c, x + 1, y + dy, w - 2, h - dy, K.e); rect(c, x, y + 1 + dy, w, h - 2 - dy, K.e);
  rect(c, x + 1, y + 1 + dy, w - 2, h - 2 - dy, K.f);
  rect(c, x + 2, y + 1 + dy, w - 4, 1, K.l); rect(c, x + 1, y + 2 + dy, 1, h - 4 - dy - lip, K.l);
  if (lip) rect(c, x + 1, y + h - 1 - lip, w - 2, lip, K.m);
}
export function button(c, x, y, w, h, label, fn, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const K = KINDS[o.disabled ? 'dark' : o.kind || 'honey'];
  const down = hit(x, y, w, h, o.disabled ? o.onDisabled || null : fn, { quiet: o.quiet || (o.disabled && !o.onDisabled) }) && !o.disabled;
  plate(c, x, y, w, h, K, down);
  const dy = down ? 2 : 0;
  // texten anpassas till knappen: två rader om knappen är hög nog, annars utan ikon, sist kortad med «…»
  let ic = o.icon, iw = ic ? (label ? 18 : 16) : 0, lines = [label];
  if (label && textW(label) + iw > w - 6) {
    if (h >= 24 && wrap(label, w - 8 - iw).length === 2) lines = wrap(label, w - 8 - iw);
    else if (ic && textW(label) <= w - 6) { ic = null; iw = 0; }
    else lines = [fit(label, w - 8 - iw)];
  }
  const tw = Math.max(...lines.map((l) => textW(l))) + iw, tx = x + Math.round((w - tw) / 2), lh = 9, th = lines.length * lh, ty = y + Math.round((h - th) / 2) + dy - 1;
  if (globalThis.__ovf && tw > w - 4) globalThis.__ovf.add(`knapp ${w}px: «${label}» ${tw}px`); // provspelet: texten får inte gå utanför knappen
  if (ic) icon(c, ic, tx, y + Math.round((h - 16) / 2) + dy - 1, o.disabled);
  if (label) lines.forEach((l, i) => text(c, l, tx + iw, ty + i * lh, { color: K.ink }));
  if (o.dot) dot(c, x + w - 5, y - 2);
}
export function dot(c, x, y) { rect(c, x, y, 7, 7, PAL.ink); rect(c, x + 1, y + 1, 5, 5, PAL.r1); rect(c, x + 1, y + 1, 2, 2, PAL.r0); }
// fyrkantig ikonknapp 24×24
export function iconButton(c, x, y, name, fn, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const s = o.size || 24, down = hit(x - 3, y - 3, s + 6, s + 6, fn);
  plate(c, x, y, s, s, KINDS[o.kind || (o.on ? 'leaf' : 'wood')], down);
  icon(c, name, x + ((s - 16) >> 1), y + ((s - 16) >> 1) - 1 + (down ? 2 : 0));
  if (o.dot) dot(c, x + s - 5, y - 3);
  if (o.badge != null) { const tw = textW(String(o.badge)); rect(c, x + s - tw - 3, y + s - 10, tw + 4, 10, PAL.ink); text(c, String(o.badge), x + s - tw - 1, y + s - 9, { color: PAL.g1 }); }
}
// slöja + ruta. → { x, y, w, h } för innehållet. Rubriken står på ett träband.
// a2: en ny ruta glider upp de första 0,18 s och slöjan tonas in (hela bildpunkter, ingen skalning som suddar pixlarna)
let popAt = -1e9;
export function popModal() { popAt = performance.now(); }
export function modal(c, w, h, title, onClose, kind = 'paper') {
  const u = Math.min(1, (performance.now() - popAt) / 180), off = Math.round((1 - u) * (1 - u) * 10) - (u > 0.6 && u < 1 ? 1 : 0);
  c.save(); c.globalAlpha = Math.min(1, 0.35 + u * 0.65); rect(c, 0, 0, V.W, V.H, PAL.veil); c.restore();
  block();
  hit(0, 0, V.W, V.H, onClose || null, { quiet: true });
  w = Math.min(w, V.cw - 8); h = Math.min(h, V.H - V.top - V.bot - 20);
  const x = Math.round((V.W - w) / 2), y = Math.round(V.top + 6 + (V.H - V.top - V.bot - h) / 2) + off;
  hit(x, y, w, h, null, { quiet: true });
  panel(c, x, y, w, h, kind);
  if (title) {
    const tw = textW(title) + 20, tx = Math.round(V.W / 2 - tw / 2);
    if (globalThis.__ovf && tw > w - 30) globalThis.__ovf.add(`rubrik ${w}px: «${title}» ${tw}px`);
    rect(c, tx - 3, y - 4, 3, 12, PAL.tr3); rect(c, tx + tw, y - 4, 3, 12, PAL.tr3);
    rect(c, tx, y - 8, tw, 16, PAL.bk5); rect(c, tx + 1, y - 7, tw - 2, 14, PAL.tr1);
    rect(c, tx + 1, y - 7, tw - 2, 1, PAL.tr0); rect(c, tx + 1, y + 5, tw - 2, 1, PAL.tr3);
    text(c, title, V.W / 2, y - 4, { align: 'c', color: PAL.cream, outline: PAL.tr4 });
  }
  if (onClose) iconButton(c, x + w - 18, y - 9, 'close', onClose, { size: 20, kind: 'paper' });
  return { x: x + 8, y: y + 14, w: w - 16, h: h - 21 };
}
