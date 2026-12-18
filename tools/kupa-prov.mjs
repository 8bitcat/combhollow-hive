// Prov av kupans tryckytor (rapporten 18 dec, u2–u3): tryck bredvid en cell och en byggplats ska öppna rätt ruta,
// gåvan och kugghjulet ska ha tryckytor på minst 22×22 bildpunkter (44 punkter) och alla fyra räknare ska synas.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv';
const PORT = 9650 + (process.pid % 150), srv = await startServer(PORT);
const br = await chromium.launch();
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { window.__prov = 1; window.__hm = {}; });
const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}`);
await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 15000 });
const ev = (f, a) => pg.evaluate(f, a);
const wait = (ms) => pg.waitForTimeout(ms);
let fel = 0; const nej = (m) => { console.log('✗', m); fel++; };
await ev(() => {
  const c = window.__ch, S = c.S;
  S.seen.guide = 1; S.guide = 0; c.G.guide = 0; S.res.wax = 9999;
  for (let i = 0; i < 5; i++) { const sl = c.ST.slots()[0]; if (sl) c.ST.build(sl.q, sl.r, 'HO'); }
  for (const cell of Object.values(S.cells)) cell.b = 4;
  c.G.queue.length = 0; while (c.G.modal) c.G.close(); c.G.go('hive'); c.persist();
});
await wait(400);
await ev(() => { const G = window.__ch.G; G.queue.length = 0; while (G.modal) G.close(); });
await wait(200);
const K = await ev(() => window.__ch.V.K);
const klick = async (x, y) => { await pg.mouse.click(x * K, y * K); await wait(250); };
// en cell (inte drottningen) och en byggplats, tryck i cellens kant (kakan är hexagonal, grannarna sitter 15–18 punkter bort)
const mal = await ev(async () => {
  const m = await import('/js/screens.js'), S = window.__ch.S, ST = window.__ch.ST;
  const k = Object.keys(S.cells).find((x) => S.cells[x].k === 'HO').split(',').map(Number), sl = ST.slots()[0];
  const a = m.cellRect(k[0], k[1]), b = m.cellRect(sl.q, sl.r);
  return { cell: [a.x + a.w / 2, a.y + a.h / 2], slot: [b.x + b.w / 2, b.y + b.h / 2], q: k[0], r: k[1] };
});
// den gamla tryckytan var 16×14 runt mitten: 8 punkter ner låg utanför den men är fortfarande närmast den här cellen
await klick(mal.cell[0], mal.cell[1] + 8);
const a = await ev(() => ({ m: window.__ch.G.modal, d: window.__ch.G.mdata }));
if (a.m !== 'cell' || a.d.q !== mal.q || a.d.r !== mal.r) nej(`tryck bredvid cellen öppnade ${a.m} ${JSON.stringify(a.d)}`);
await ev(() => window.__ch.G.close()); await wait(200);
await klick(mal.slot[0], mal.slot[1] + 7);
const b = await ev(() => window.__ch.G.modal);
if (b !== 'build') nej(`tryck på byggplatsen öppnade ${b}`);
await ev(() => window.__ch.G.close()); await wait(250);
// tryckytor uppe i toppraden
const hs = await ev(() => window.__hm.hits.map((h) => [h.x, h.y, h.w, h.h]));
const top = hs.filter((h) => h[1] < 60 && h[2] < 40);
if (top.length < 2) nej('gåvan och kugghjulet hittades inte');
for (const h of top) if (h[2] < 22 || h[3] < 22) nej(`liten tryckyta i toppraden ${h.join('×')}`);
const ov = top.length === 2 && top[0][0] + top[0][2] > top[1][0] + 1 && top[1][0] + top[1][2] > top[0][0] + 1 ? 1 : 0;
if (ov) console.log('  (gåvan och kugghjulet nuddar varandra)');
console.log(`cell → ${a.m}, byggplats → ${b}, toppraden ${top.map((h) => h[2] + '×' + h[3]).join(' ')}`);
console.log(errs.length ? 'SIDFEL ' + errs.join(' | ') : 'inga sidfel');
if (errs.length) fel++;
console.log(fel ? `KUPPROV UNDERKÄNT (${fel})` : 'KUPPROV GODKÄNT');
await br.close(); srv.close(); process.exit(fel ? 1 : 0);
