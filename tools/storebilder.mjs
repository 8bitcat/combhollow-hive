// Skärmbilder till App Store ur riktiga nätter (aldrig startskärmen, APPLE-FEL B 2.3.3), stående, utan rubriker.
//   node tools/storebilder.mjs [en|sv] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<en|sv>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken, 1242×2208)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 9100 + Math.floor(Math.random() * 300);
const IAP = process.argv[2] === 'iap';
const SPRAK = IAP ? ['en'] : process.argv[2] ? [process.argv[2]] : ['en', 'sv'];
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : process.argv[3] ? [process.argv[3]] : ['iphone69', 'iphone65', 'ipad'];
const srv = await startServer(PORT);
const br = await chromium.launch();
const fel = [];
for (const lang of SPRAK) for (const enh of ENHETER) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr });
  pg.on('pageerror', (e) => fel.push(e.message));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"482915","vanner":[]}' }));
  // en spelare en bit in: elva nätter klara, guiden sedd, lön sparad
  await pg.addInitScript(() => {
    const S = { night: 12, best: {}, done: {}, pay: 230, seen: { guide: 1, notis: 1, wn: '1.1', lakeVisit: 1, missions: 1 }, streak: { n: 4, best: 4, last: '2026-12-13' } };
    for (let i = 1; i <= 11; i++) { S.best[i] = i % 3 ? 3 : 2; S.done[i] = 1; }
    if (!localStorage.getItem('combhollow.save')) localStorage.setItem('combhollow.save', JSON.stringify(S));
  });
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&dag=2026-12-14${IAP ? '' : '&allt=1'}${enh.startsWith('iphone') || IAP ? '&notch=1' : ''}`);
  await pg.waitForFunction(() => window.__hm?.ready, null, { timeout: 20000 });
  const ev = (f, a) => pg.evaluate(f, a);
  const tap = async (lx, ly) => { const p = await ev(([x, y]) => { const v = window.__hm.V, r = document.getElementById('game').getBoundingClientRect(); return [x * r.width / v.W, y * r.height / v.H]; }, [lx, ly]); await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(120); };
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  fs.mkdirSync(mapp, { recursive: true });
  let n = 0;
  const bild = async () => { await ev(() => { const N = window.__hm.N; if (N) { N.tubeNext = 1e9; N.darkUntil = 0; } }); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(mapp, `${enh}-${++n}.png`) }); };
  const stang = () => ev(() => { const G = window.__hm.G; G.modal = null; G.queue = []; });
  if (IAP) {
    await ev(() => { const h = window.__hm; h.goHome(); h.G.queue = []; h.G.modal = 'shop'; h.G.mdata = {}; });
    await pg.waitForTimeout(600); await pg.screenshot({ path: path.join(mapp, 'granskning.jpg'), type: 'jpeg', quality: 92 });
    console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); continue;
  }
  // gå till gäst nr i i natten och vänta tills den står vid disken
  const gast = async (i, villkor) => {
    const k = await ev(([i, v]) => { const N = window.__hm.N; let k = i; if (v) { k = N.guests.findIndex((g, j) => j >= i && (v === 'monster' ? g.rule : !g.rule)); if (k < 0) k = i; } N.gi = k - 1; window.__hm.prov.phase('pause'); return k; }, [i, villkor || null]);
    for (let t = 0; t < 40; t++) { await pg.waitForTimeout(150); if (await ev(() => window.__hm.N.phase === 'desk')) break; }
    await ev(() => { const N = window.__hm.N; N.tubeNext = 1e9; N.darkUntil = 0; });
    await pg.waitForTimeout(700);
    return k;
  };
  const natt = async (nr) => { await ev((nr) => { const h = window.__hm; h.G.go('home'); h.startNight(nr); h.G.modal = null; h.G.queue = []; }, nr); await pg.waitForTimeout(1600); await stang(); };
  // 1. natt 12: en gäst vid disken, legitimationen framme
  await natt(12); await gast(2, 'monster'); await bild();
  // 2. lampan tänd mot väggen (skuggregeln), samma natt
  await gast(0, 'human'); await ev(() => { window.__hm.N.lampOn = true; }); await pg.waitForTimeout(600); await bild(); await ev(() => { window.__hm.N.lampOn = false; });
  // 3. regelkortet: nattens regler
  await ev(() => { window.__hm.N.doc = 'rules'; }); await bild(); await ev(() => { window.__hm.N.doc = 'id'; });
  // 4. en gäst som inte är människa avslöjas (FULLT)
  await gast(0, 'monster'); await ev(() => window.__hm.prov.decide(false)); await pg.waitForTimeout(700); await bild();
  // 5. knackningarna i korridoren
  await ev(() => window.__hm.prov.knock()); await pg.waitForTimeout(2050); await bild();
  // 6. rum 6 ringer: telefonen besvaras
  await natt(9); await gast(3);
  await ev(() => { const N = window.__hm.N; N.call = N.gi; N.called = true; window.__hm.prov.phase('phone'); });
  await pg.waitForTimeout(500);
  const P = await ev(() => window.__hm.lay()), V = await ev(() => ({ ...window.__hm.V }));
  await tap(V.cx + V.cw - 24, P.deskY - 6); await pg.waitForTimeout(1500); await bild();
  await pg.close();
  console.log(`✓ ${lang} ${enh}: ${n} bilder`);
}
await br.close(); srv.close();
if (fel.length) { console.log('FEL:\n' + [...new Set(fel)].join('\n')); process.exitCode = 1; }
