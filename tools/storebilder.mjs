// Skärmbilder till App Store ur riktigt spel (aldrig startskärmen, APPLE-FEL B 2.3.3), stående, utan rubriker.
// En bot spelar första året och en bit in i det andra (samma bot som tools/balans.mjs), sedan tas bilderna.
//   node tools/storebilder.mjs [sprak[,sprak…]|alla] [iphone69|iphone65|ipad]
//   → app/store/skarmbilder/<sprak>/iphone69-N.png (1320×2868), iphone65-N.png (1242×2688), ipad-N.png (2064×2752)
//   node tools/storebilder.mjs iap  → app/store/iap/granskning.jpg (butiken, 1242×2208)
// Laddas upp med: node app/tools/asc-app.mjs bilder [--om]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 9100 + (process.pid % 700);
const IAP = process.argv[2] === 'iap';
const ALLA = ['en', 'sv', ...fs.readdirSync(path.join(ROOT, 'js', 'i18n')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3))];
const arg = process.argv[2];
const SPRAK = IAP ? ['en'] : !arg || arg === 'alla' ? ALLA : arg.split(',');
const ENHET = { iphone69: { vp: [440, 956], dpr: 3 }, iphone65: { vp: [414, 896], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 }, iap: { vp: [414, 736], dpr: 3 } };
const ENHETER = IAP ? ['iap'] : process.argv[3] ? [process.argv[3]] : ['iphone69', 'iphone65', 'ipad'];
const VANNER = '{"ok":true,"kod":"482915","gavor":0,"vanner":[{"kod":"222333","namn":"Busy Bee","rang":203,"streak":6,"kupa":"43DR142HO233PO153BA144VA132HO1","inne":true},{"kod":"444555","namn":"Amber Drone","rang":202,"streak":3,"kupa":"43DR142HO1","inne":false},{"kod":"777888","namn":"Clover Hum","rang":104,"streak":1,"kupa":"43DR1","inne":false}]}';
const srv = await startServer(PORT);
const br = await chromium.launch();
const fel = [];
for (const lang of SPRAK) for (const enh of ENHETER) {
  const E = ENHET[enh];
  const pg = await br.newPage({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr });
  pg.on('pageerror', (e) => fel.push(`${lang}/${enh}: ${e.message}`));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 404, body: '' }));
  await pg.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: VANNER }));
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&dag=2026-12-14${enh.startsWith('iphone') || IAP ? '&notch=1' : ''}`);
  await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 20000 });
  const ev = (f, a) => pg.evaluate(f, a);
  // boten: ett helt år, vintern klarad, sedan halva våren och sommaren år 2 med bina ute
  await ev(() => {
    const { ST, S, G } = window.__ch; G.guideSkip(); S.seen.notis = 1;
    const BUILD = (k) => { const sl = ST.slots(); if (!sl.length || S.res.wax < ST.nextCost()) return false; const p = sl[0]; return ST.build(p.q, p.r, k); };
    const spela = (tills) => {
      let t = 0;
      while (!ST.yearEnd() && t < tills) {
        ST.step(0.5, null); t += 0.5;
        if (t % 10 < 0.5) {
          ST.sendAll(); const C = ST.caps(), need = ST.winterNeed();
          const va = ST.typeCount('VA', false), ba = ST.typeCount('BA', false);
          const want = va < 1 ? 'VA' : C.honey < need * 1.1 ? 'HO' : S.bees >= C.bees - 1 && ba <= va ? 'BA' : S.res.pollen > C.pollen * 0.85 ? 'PO' : va < 1 + Math.floor(ST.cellCount() / 4) ? 'VA' : 'HO';
          if (!BUILD(want) && S.res.wax >= 60) {
            const k = Object.keys(S.cells).filter((x) => S.cells[x].k === 'HO' && S.cells[x].lvl < 3).sort((a, b) => S.cells[a].lvl - S.cells[b].lvl)[0];
            if (k) { const [q, r] = k.split(',').map(Number); if (S.res.wax >= ST.upCost(S.cells[k])) ST.upgrade(q, r); }
          }
        }
      }
    };
    spela(1e9);
    const r = ST.winter(); if (r.ok && r.choice) ST.chooseAbility(r.choice[0]);
    spela(5.5 * 90); ST.sendAll();
    S.streak = { n: 5, last: '2026-12-14', best: 5, freeze: '' }; S.gift.last = '2026-12-14'; S.seen.starterShown = S.sessions;
    G.queue = []; G.modal = null; G.go('hive'); window.__ch.persist();
  });
  await pg.waitForTimeout(1200);
  const mapp = IAP ? path.join(ROOT, 'app', 'store', 'iap') : path.join(ROOT, 'app', 'store', 'skarmbilder', lang);
  fs.mkdirSync(mapp, { recursive: true });
  if (IAP) {
    await ev(() => { const G = window.__ch.G; G.queue = []; G.show('shop'); });
    await pg.waitForTimeout(600); await pg.screenshot({ path: path.join(mapp, 'granskning.jpg'), type: 'jpeg', quality: 92 });
    console.log('✓ app/store/iap/granskning.jpg'); await pg.close(); continue;
  }
  let n = 0;
  const bild = async () => { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(mapp, `${enh}-${++n}.png`) }); };
  const visa = (m) => ev((m) => { const G = window.__ch.G; G.queue = []; G.modal = null; if (m) G.show(m); }, m);
  await visa(null); await bild();                                   // 1 kupan på sommaren, bina ute
  await ev(() => window.__ch.G.go('meadow')); await bild();         // 2 ängarna
  await ev(() => window.__ch.G.go('hive')); await visa('build'); await bild();   // 3 bygga en ny cell
  await visa('goal'); await bild();                                 // 4 vintermålet
  await visa('friends'); await bild();                              // 5 vännerna och svärmbina
  await visa('shop'); await bild();                                 // 6 butiken
  console.log(`✓ ${lang} ${enh}: ${n} bilder`);
  await pg.close();
}
await br.close(); srv.close();
if (fel.length) { console.log('FEL:\n' + fel.join('\n')); process.exit(1); }
