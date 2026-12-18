// Prov av dagens uppdrag (rapporten 18 dec, s1): bygg och flygturer räknas, belöningen hämtas en gång,
// kistan öppnas först när alla tre är hämtade, och en ny dag ger nya uppdrag.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9550 + (process.pid % 100), srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv&dag=2026-12-18`);
await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 15000 });
const r = await pg.evaluate(() => {
  const { ST, S, G } = window.__ch; G.guideSkip(); S.res.wax = 9999; S.built = 8;
  const Q = ST.quests(), ut = { day: Q.day, kinds: Q.list.map((q) => q.k) };
  // fyll alla tre genom spelets egna funktioner där det går, annars questAdd
  for (const q of Q.list) {
    if (q.k === 'build') { for (let i = 0; i < q.goal; i++) { const sl = ST.slots()[0]; ST.build(sl.q, sl.r, 'HO'); } }
    else ST.questAdd(q.k, q.goal);
  }
  ut.klara = Q.list.map((q) => q.n >= q.goal);
  ut.kistaFore = ST.chestClaim();
  const w0 = S.res.wax, p0 = S.res.pollen, h0 = S.res.honey;
  ut.hamta = Q.list.map((q, i) => !!ST.questClaim(i));
  ut.igen = !!ST.questClaim(0);
  ut.okat = S.res.wax > w0 || S.res.pollen > p0 || S.res.honey > h0;
  const b0 = S.bees; ut.kista = ST.chestClaim(); ut.bi = S.bees - b0; ut.kistaIgen = ST.chestClaim();
  return ut;
});
console.log(JSON.stringify(r));
let fel = 0; const nej = (m) => { console.log('✗', m); fel++; };
if (r.kinds.length !== 3 || new Set(r.kinds).size !== 3) nej('tre olika uppdrag');
if (!r.klara.every(Boolean)) nej('uppdragen räknades inte');
if (r.kistaFore) nej('kistan öppnades före uppdragen');
if (!r.hamta.every(Boolean) || r.igen) nej('belöningen hämtades fel');
if (!r.okat) nej('belöningen gav inget');
if (!r.kista || r.bi !== 1 || r.kistaIgen) nej('kistan');
// ny dag → nya uppdrag
await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv&dag=2026-12-19`);
await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 15000 });
const d2 = await pg.evaluate(() => { const Q = window.__ch.ST.quests(); return { day: Q.day, got: Q.list.some((q) => q.got), chest: Q.chest }; });
if (d2.day !== '2026-12-19' || d2.got || d2.chest) nej('ny dag gav inte nya uppdrag ' + JSON.stringify(d2));
console.log(errs.length ? 'SIDFEL ' + errs.join(' | ') : 'inga sidfel'); if (errs.length) fel++;
console.log(fel ? `UPPDRAGSPROV UNDERKÄNT (${fel})` : 'UPPDRAGSPROV GODKÄNT');
await br.close(); srv.close(); process.exit(fel ? 1 : 0);
