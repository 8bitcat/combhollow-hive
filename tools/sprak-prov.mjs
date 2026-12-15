// Provspel av språken i 1.2: node tools/sprak-prov.mjs [alla|de,fr,…] [--bilder]
// Går igenom alla rutor och skärmar på varje språk och samlar text som går utanför knappar, rubriker och rutor
// (krokarna i ui.js och font.js när globalThis.__ovf finns). Fel i konsolen räknas också.
// --bilder: sparar skärmbilder i shots/sprak-<id>-*.png (start, butik, inställningar, natten, regelkort, gryning).
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const arg = process.argv[2] || 'alla', BILDER = process.argv.includes('--bilder');
const SPRAK = arg === 'alla' ? ALLA : arg.split(',');
const PORT = 9081 + Math.floor(Math.random() * 400);
fs.mkdirSync('shots', { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch();
const done = Object.fromEntries(Array.from({ length: 29 }, (_, i) => [i + 1, 1]));
const best = Object.fromEntries(Array.from({ length: 29 }, (_, i) => [i + 1, 3 - (i % 2)]));
const save = { v: 1, night: 21, lake: 27, done, best, pay: 640, endings: { stay: 1, leave: 1 }, seen: { guide: 1, forstaBeslut: 1, forstaAvslojad: 1, wn: '1.1' } };
const rapport = {};
for (const lang of SPRAK) {
  const pg = await br.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
  const errs = [];
  pg.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await pg.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"123456","vanner":[]}' }));
  await pg.addInitScript((s) => { globalThis.__ovf = new Set(); if (!sessionStorage.getItem('satt')) { localStorage.setItem('combhollow.save', JSON.stringify(s)); sessionStorage.setItem('satt', '1'); } }, save);
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1&dag=2026-12-21&allt=1`);
  await pg.waitForFunction(() => window.__hm?.ready, null, { timeout: 30000 });
  await pg.waitForTimeout(800);
  let i = 0;
  const ev = (f, a) => pg.evaluate(f, a);
  const frame = () => pg.waitForTimeout(160);
  const shot = async (name, alltid) => { await pg.waitForTimeout(250); if (BILDER || alltid) await pg.screenshot({ path: `shots/sprak-${lang}-${String(++i).padStart(2, '0')}-${name}.png` }); };
  const close = () => ev(() => { const G = window.__hm.G; G.queue.length = 0; G.close(); });
  const show = async (m, d) => { await close(); await ev(([m, d]) => window.__hm.G.show(m, d), [m, d]); await frame(); };
  await close(); await frame(); await shot('start');
  const D = await ev(async () => { const d = await import('/js/data.js'); return { rules: Object.keys(d.RULES), endings: Object.keys(d.ENDINGS), reg: Object.keys(d.REGISTER), lost: Object.keys(d.LOST) }; });
  // alla rutor
  for (const [m, d] of [['settings'], ['lang'], ['more'], ['notis'], ['friends'], ['gift'], ['gear'], ['pause'], ['missions'], ['event'], ['decor'],
    ['whatsnew'], ['lakeopen', {}], ['dailydone'], ['dark', { n: 9, clock: '04:12' }], ['nightinfo', { n: 12 }], ['nightinfo', { n: 24 }],
    ['shop', {}], ['shop', { mark: 'lakewing' }], ['reward', { icon: 'key', title: 'X', body: 'Y' }], ['choice']]) {
    await show(m, d);
    if (['settings', 'shop', 'missions'].includes(m) && !d?.mark) await shot(m);
  }
  for (const k of D.rules) { await show('rulecard', { rules: [k], n: 25, one: true }); if (k === D.rules[0]) await shot('regelkort'); }
  for (const k of D.endings) await show('ending', { k, again: true });
  for (let n = 1; n <= 29; n++) await show('story', { n });
  for (const k of D.reg) await show('regentry', { k });
  for (const k of D.lost) await show('lostitem', { k });
  await show('dawn', { n: 24, stars: 3, results: [], pay: 60, bonus: 60, found: D.lost[0] }); await shot('gryning');
  // gästboken
  await close(); await ev(() => window.__hm.G.go('book')); await frame();
  for (const off of [0, 260, 520, 900, 1300]) { await ev((o) => window.__hm.scrollTo('book', o), off); await frame(); }
  await shot('gastboken');
  await ev(() => window.__hm.G.go('home')); await frame();
  // en natt vid disken: alla tre papper
  await ev(() => { window.__hm.S.lake = 24; window.__hm.startNight(24); });
  await pg.waitForTimeout(500); await close();
  await pg.waitForFunction(() => window.__hm.N?.phase === 'desk', null, { timeout: 20000 }).catch(() => errs.push('natten kom aldrig till disken'));
  await ev(() => { const N = window.__hm.N; N.tubeNext = 1e9; N.darkUntil = 0; });
  for (const doc of ['id', 'book', 'rules']) { await ev((d) => { window.__hm.N.doc = d; }, doc); await frame(); if (doc === 'id') await shot('natten'); }
  await ev(() => window.__hm.prov.decide(false)); await pg.waitForTimeout(1200);
  const ovf = await ev(() => [...globalThis.__ovf]);
  rapport[lang] = { ovf, errs };
  console.log(`${lang}: ${ovf.length} utanför, ${errs.length} fel`);
  for (const o of ovf.slice(0, 40)) console.log('   ', o);
  for (const e of errs.slice(0, 5)) console.log('   FEL', e);
  await pg.close();
}
fs.writeFileSync('shots/sprak-rapport.json', JSON.stringify(rapport, null, 1));
await br.close(); srv.close(); process.exit(0);
