// Det gemensamma navet: vilken skärm som visas, vilken ruta som ligger överst, drottningens repliker och små meddelanden.
// Modulerna pratar med varandra genom G i stället för att importera varandra.
import { V, PAL, rect, panel } from './gfx.js';
import { text, para, wrap, textW, LINE } from './font.js';
import { hit, block, popModal } from './ui.js';
import { L } from './i18n.js';
import { play } from './sound.js';
import { drawBee } from './art.js';

export const G = {
  t: 0, screen: 'hive', data: null, modal: null, mdata: null, queue: [],
  go(screen, data = null) { G.screen = screen; G.data = data; G.modal = null; G.onScreen?.(screen); },
  // rutor som ska visas efter varandra (belöning, erbjudande …): nästa visas när den förra stängs
  // data är alltid ett objekt: rutor som minns något (vinterns resultat) sparar det i d mellan bildrutorna.
  show(modal, data = null) { data = data || {}; if (G.modal) G.queue.push([modal, data]); else { G.modal = modal; G.mdata = data; popModal(); play('oppna'); } },
  close() { G.modal = null; G.mdata = null; const n = G.queue.shift(); if (n) { G.modal = n[0]; G.mdata = n[1]; popModal(); play('oppna'); } else play('stang', 0.6); },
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
  const y = V.top + 44 + Math.round(Math.max(0, 1 - age * 8) * -20), x = Math.round(V.W / 2 - w / 2);
  panel(c, x, y, w, h, toast.kind === 'bad' ? 'red' : toast.kind === 'good' ? 'leaf' : 'paper');
  lines.forEach((l, i) => text(c, l, V.W / 2, y + 5 + i * LINE, { align: 'c', color: toast.kind === 'info' ? PAL.bk4 : PAL.cream }));
}

// ---------- drottningens repliker (pratbubbla med porträtt) ----------
let dlg = null;
export function queenSays(lines, onDone) { dlg = { lines, i: 0, t0: G.t, onDone }; }
export const talking = () => !!dlg;
export function drawTalk(c) {
  if (!dlg) return;
  const str = L(dlg.lines[dlg.i]);
  const n = Math.floor((G.t - dlg.t0) * 40), done = n >= str.length;
  block();
  hit(0, 0, V.W, V.H, () => {
    if (!done) { dlg.t0 = -99; return; }
    if (dlg.i + 1 < dlg.lines.length) { dlg.i++; dlg.t0 = G.t; } else { const f = dlg.onDone; dlg = null; f?.(); }
  }, { quiet: true });
  const w = V.cw - 12, h = 58, x = V.cx + 6, y = V.H - V.bot - h - 52;
  panel(c, x, y, w, h, 'paper');
  rect(c, x + 6, y + 8, 28, 28, PAL.bk4); rect(c, x + 7, y + 9, 26, 26, PAL.r3);
  drawBee(c, x + 20, y + 22, G.t, false, true);
  const nm = L(['The Queen', 'Drottningen']), nw = textW(nm) + 10;
  rect(c, x + 40, y - 6, nw, 13, PAL.bk5); rect(c, x + 41, y - 5, nw - 2, 11, PAL.tr1); text(c, nm, x + 45, y - 3, { color: PAL.cream });
  para(c, str, x + 40, y + 11, w - 46, { color: PAL.bk4, n: done ? null : n });
  if (done && Math.floor(G.t * 2.5) % 2) text(c, '»', x + w - 11, y + h - 13, { color: PAL.r2 });
}
