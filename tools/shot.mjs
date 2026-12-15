// Skärmbilder med Playwright: node tools/shot.mjs [sv|en] [bredd höjd dpr]
// Ny spelare → natt 1 med guiden, gästen, papperen, lampan, knackningarna, gryningen, start och alla rutor.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 393), H = +(process.argv[4] || 852), D = +(process.argv[5] || 3);
const PORT = 8981 + Math.floor(Math.random() * 500);
fs.mkdirSync('shots', { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D });
const errs = [];
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"123456","vanner":[{"kod":"222333","namn":"Brass Owl","rang":5,"streak":4,"idag":{"stjarnor":3,"tips":4,"ledtradar":0},"inne":true},{"kod":"444555","namn":"Foggy Moth","rang":2,"streak":0,"idag":null,"inne":false}]}' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1&dag=2026-12-14`);
await pg.waitForFunction(() => window.__hm?.ready, null, { timeout: 20000 });
const n = { i: 0 };
const shot = async (name) => { await pg.waitForTimeout(300); await pg.screenshot({ path: `shots/${lang}-${String(++n.i).padStart(2, '0')}-${name}.png` }); };
const tap = async (lx, ly) => { const p = await pg.evaluate(([x, y]) => { const v = window.__hm.V, r = document.getElementById('game').getBoundingClientRect(); return [x * r.width / v.W, y * r.height / v.H]; }, [lx, ly]); await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(90); };
const ev = (f, a) => pg.evaluate(f, a);
const V = await ev(() => ({ ...window.__hm.V }));
await pg.waitForTimeout(2200);
await shot('natt1-guide');
for (let i = 0; i < 6; i++) await tap(V.W / 2, 60);
await shot('natt1-regelkort');
await ev(() => { window.__hm.G.close(); });
await shot('natt1-gast');
const P0 = await ev(() => window.__hm.lay()); const sy = P0.sy, docY = P0.docY, BY = P0.btnY;
await tap(V.cx + 4 + (V.cw - 34) / 3 * 1.5, docY + 8); await shot('bokning');
await tap(V.cx + 4 + (V.cw - 34) / 3 * 2.5, docY + 8); await shot('regler');
await tap(V.cx + V.cw - 14, docY + 10); await pg.waitForTimeout(400); await shot('lampa');
await tap(V.cx + V.cw - 14, docY + 10);
// spela natten: rätt svar på varje gäst (proven läser facit)
for (let k = 0; k < 60; k++) {
  const st = await ev(() => { const N = window.__hm.N; return N ? { phase: N.phase, gi: N.gi, len: N.guests.length, human: N.guests[N.gi] ? !N.guests[N.gi].rule : null } : null; });
  if (!st || st.phase === 'dawn') break;
  if (st.phase === 'phone') { const P1 = await ev(() => window.__hm.lay()); await shot('telefon'); await tap(V.cx + V.cw - 24, P1.deskY - 6); await pg.waitForTimeout(500); await shot('rum6'); for (let i = 0; i < 4; i++) await tap(V.W / 2, V.H / 2); continue; }
  if (st.phase !== 'desk') { await pg.waitForTimeout(500); continue; }
  const bw = Math.floor((V.cw - 12) / 2), by = BY + 12;
  // gäst 2 får nyckeln trots att den saknar bokning, för att visa knackningarna
  if (st.gi === 1) { await tap(V.cx + 8 + bw + bw / 2, by); await pg.waitForTimeout(2600); await shot('knack-visar'); const seq = await ev(() => window.__hm.N.knock?.seq || []); await pg.waitForTimeout(seq.length * 800 + 600); for (const r of seq) { const i = r - 1, dw = Math.floor((V.cw - 28) / 4); await tap(V.cx + 14 + (i % 4) * dw + dw / 2, docY + 30 + Math.floor(i / 4) * 54 + 20); } await shot('knack-klar'); await pg.waitForTimeout(1800); continue; }
  await tap(st.human ? V.cx + 8 + bw + bw / 2 : V.cx + 4 + bw / 2, by);
  if (!st.human) { await pg.waitForTimeout(500); await shot('avslojad-' + st.gi); }
  await pg.waitForTimeout(1700);
}
await pg.waitForTimeout(2200); await shot('gryning');
for (const m of ['notis', 'shop', 'gear', 'gift', 'friends', 'settings', 'more', 'pause', 'rulecard', 'choice']) {
  await ev((k) => { const G = window.__hm.G; G.queue = []; G.modal = k; G.mdata = k === 'rulecard' ? { rules: ['shadow', 'room6'], n: 4 } : {}; }, m);
  await pg.waitForTimeout(m === 'friends' || m === 'more' ? 900 : 150); await shot('ruta-' + m);
}
await ev(() => { const h = window.__hm; h.G.modal = null; h.G.queue = []; h.goHome(); }); await shot('start');
await ev(() => { window.__hm.G.go('book'); }); await shot('gastbok');
// en senare natt med många regler (allt upplåst i webbläsaren med ?allt)
await ev(() => { const h = window.__hm; h.G.go('home'); h.S.night = 18; h.S.seen.guide = 1; h.startNight(18); h.G.modal = null; h.G.queue = []; });
await pg.waitForTimeout(2400); await shot('natt18');
await tap(V.cx + 4 + (V.cw - 34) / 3 * 2.5, docY + 8); await shot('natt18-regler');
console.log(errs.length ? 'FEL I KONSOLEN:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel', `· ${n.i} bilder i shots/`);
await br.close(); srv.close();
