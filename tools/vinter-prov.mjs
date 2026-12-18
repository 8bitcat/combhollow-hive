// Prov av vintern med riktiga tryck (rapporten 18 dec, u1): Vinter-knappen i mätaren → «Gå in i vintern» två gånger
// tätt (dubbeltryck) → resultatet ska synas, året ska bara räknas upp en gång och gåvan ska gå att välja.
// Förr öppnade knappen rutan utan data, så resultatet tappades och tryck nummer två gav en missad vinter.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv';
const PORT = 9800 + (process.pid % 150), srv = await startServer(PORT);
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
const tap = async (h) => { const k = await ev(() => window.__ch.V.K); await pg.mouse.click((h[0] + h[2] / 2) * k, (h[1] + h[3] / 2) * k); };
const hits = () => ev(() => (window.__hm.hits || []).map((h) => [h.x, h.y, h.w, h.h]));
const lage = () => ev(() => { const c = window.__ch; return { year: c.S.year, wins: c.S.wins, misses: c.S.misses || 0, bees: c.S.bees, modal: c.G.modal, res: !!c.G.mdata?.res }; });
let fel = 0; const nej = (m) => { console.log('✗', m); fel++; };

// år 1, sista hösten, målet nått, guiden förbi
await ev(() => {
  const c = window.__ch, S = c.S;
  S.seen.guide = 1; S.guide = 0; c.G.guide = 0; S.res.wax = 9999;
  for (let i = 0; i < 6; i++) { const sl = c.ST.slots()[0]; if (sl) c.ST.build(sl.q, sl.r, 'HO'); }
  for (const cell of Object.values(S.cells)) cell.b = 4;
  S.yt = 12 * 90 - 5; S.res.honey = 2000; S.bees = 20;
  c.G.queue.length = 0; c.G.close(); c.G.go('hive'); c.persist();
});
for (let i = 0; i < 4; i++) { await wait(200); await ev(() => { const G = window.__ch.G; G.queue.length = 0; if (G.modal) G.close(); }); }
await wait(300);
const fore = await lage();
// Vinter-knappen i mätaren (52×18)
const vk = (await hits()).find((h) => h[2] === 52 && h[3] === 18);
if (!vk) nej('Vinter-knappen syns inte'); else await tap(vk);
await wait(300);
if ((await lage()).modal !== 'winter') nej('vinterrutan öppnades inte');
// «Gå in i vintern»: den breda knappen längst ner i rutan, två tryck tätt
const gk = (await hits()).filter((h) => h[2] > 150 && h[3] === 22).sort((a, b) => b[1] - a[1])[0];
if (!gk) nej('«Gå in i vintern» hittades inte');
else { await tap(gk); await wait(40); await tap(gk); }
await wait(500);
const efter = await lage();
console.log('före', JSON.stringify(fore), 'efter', JSON.stringify(efter));
if (efter.year !== fore.year + 1) nej(`året räknades fel: ${fore.year} → ${efter.year}`);
if (efter.misses !== fore.misses) nej('dubbeltrycket gav en missad vinter');
if (efter.modal !== 'winter' || !efter.res) nej('resultatet visas inte');
// «Välj drottningens gåva»
const vg = (await hits()).filter((h) => h[2] > 150 && h[3] === 22).sort((a, b) => b[1] - a[1])[0];
await wait(900); if (vg) await tap(vg); await wait(400);
if ((await lage()).modal !== 'ability') nej('drottningens gåva öppnades inte');
await pg.screenshot({ path: 'shots/vinter-prov.png' }).catch(() => {});
console.log(errs.length ? 'SIDFEL ' + errs.join(' | ') : 'inga sidfel');
if (errs.length) fel++;
console.log(fel ? `VINTERPROV UNDERKÄNT (${fel})` : 'VINTERPROV GODKÄNT');
await br.close(); srv.close(); process.exit(fel ? 1 : 0);
