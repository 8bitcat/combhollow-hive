// Det gemensamma navet: vilken skärm som visas, vilken ruta som ligger överst, repliker och små meddelanden.
// Modulerna pratar med varandra genom G i stället för att importera varandra.
import { V, PAL, rect, panel, icon, blit } from './gfx.js';
import { text, para, wrap, textW, LINE } from './font.js';
import { hit, block } from './ui.js';
import { L } from './i18n.js';
import { play, blip } from './sound.js';
import { photoSprite } from './guests.js';

export const G = {
  t: 0, screen: 'home', data: null, modal: null, mdata: null, queue: [],
  go(screen, data = null) { G.screen = screen; G.data = data; G.talkY = null; G.modal = null; G.onScreen?.(screen); },
  // rutor som ska visas efter varandra (belöning, erbjudande …): nästa visas när den förra stängs
  show(modal, data = null) { if (G.modal) G.queue.push([modal, data]); else { G.modal = modal; G.mdata = data; play('oppna'); } },
  close() { G.modal = null; G.mdata = null; const n = G.queue.shift(); if (n) { G.modal = n[0]; G.mdata = n[1]; play('oppna'); } else play('stang', 0.6); },
  st8(h) { try { window.stats8?.h(h); } catch { /* ingen statistik */ } },
};

// ---------- små meddelanden överst ----------
let toast = null;
export function say1(msg, kind = 'info') { toast = { msg, kind, t: G.t }; }
export function drawToast(c) {
  if (!toast) return;
  const age = G.t - toast.t;
  if (age > 2.8) { toast = null; return; }
  const lines = wrap(toast.msg, V.cw - 40), w = Math.max(...lines.map((l) => textW(l))) + 16, h = lines.length * LINE + 9;
  const y = V.top + 24 + Math.round(Math.max(0, 1 - age * 8) * -20), x = Math.round(V.W / 2 - w / 2);
  panel(c, x, y, w, h, toast.kind === 'bad' ? 'red' : toast.kind === 'good' ? 'crt' : 'paper');
  lines.forEach((l, i) => text(c, l, V.W / 2, y + 5 + i * LINE, { align: 'c', color: toast.kind === 'bad' ? PAL.white : toast.kind === 'good' ? PAL.crt0 : PAL.ink }));
}

// ---------- repliker ----------
// rader: { who: 'guest'|'phone'|'vale'|'you', name, text: [en, sv], g (gästen, för porträttet), voice }
// Texten skrivs fram; ett tryck visar hela, nästa tryck går vidare.
let dlg = null;
export function talk(lines, onDone) { dlg = { lines, i: 0, t0: G.t, onDone }; }
export const talking = () => !!dlg;
export const talkLine = () => (dlg ? dlg.lines[dlg.i] : null);
export function talkIsTyping() { if (!dlg) return false; const ln = dlg.lines[dlg.i]; return Math.floor((G.t - dlg.t0) * 42) < L(ln.text).length; }
export function drawTalk(c) {
  if (!dlg) return;
  const ln = dlg.lines[dlg.i], str = L(ln.text);
  const n = Math.floor((G.t - dlg.t0) * 42), done = n >= str.length;
  if (!done && str[n] && str[n] !== ' ' && Math.floor(n / 2) !== dlg.lastBlip) { dlg.lastBlip = Math.floor(n / 2); blip(ln.voice || 'mellan'); }
  block();
  const next = () => {
    if (!done) { dlg.t0 = -99; return; }
    if (dlg.i + 1 < dlg.lines.length) { dlg.i++; dlg.t0 = G.t; play('sida', 0.4); } else { const f = dlg.onDone; dlg = null; f?.(); }
  };
  hit(0, 0, V.W, V.H, next, { quiet: true });
  const w = V.cw - 10, h = 70, x = V.cx + 5, y = G.talkY ?? Math.round(V.H - V.bot - h - 52);
  const phone = ln.who === 'phone', K = phone ? 'crt' : 'paper', ink = phone ? PAL.crt0 : PAL.ink;
  panel(c, x, y, w, h, K);
  // porträtt: gästens foto, telefonen eller portiern
  rect(c, x + 5, y + 6, 30, 32, PAL.ink); rect(c, x + 6, y + 7, 28, 30, phone ? PAL.crt3 : PAL.sage);
  if (ln.g) blit(c, photoSprite(ln.g), x + 6, y + 6, 2); else icon(c, phone ? 'phone' : ln.who === 'vale' ? 'key' : 'lamp', x + 12, y + 14, phone ? PAL.crt0 : PAL.ink, phone ? PAL.crt2 : PAL.pale2);
  const nm = ln.name ? L(ln.name) : '';
  if (nm) { const nw = textW(nm) + 10; rect(c, x + 40, y - 6, nw, 13, PAL.ink); rect(c, x + 41, y - 5, nw - 2, 11, phone ? PAL.crt2 : PAL.red); text(c, nm, x + 45, y - 3, { color: PAL.white }); }
  para(c, str, x + 41, y + 11, w - 48, { color: ink, n: done ? null : n });
  if (done && Math.floor(G.t * 2.5) % 2) text(c, '»', x + w - 11, y + h - 13, { color: phone ? PAL.crt1 : PAL.red });
}
