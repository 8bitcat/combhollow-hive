// Prov (tornets «Dela + Fler spel», 2026-12-15): «Bjud in en vän» och dagens delning ger App Store-länken, och «Fler spel»
// visar listan från appar.8bitcat.io med nät och reservlistan utan nät.
//   node tools/dela-prov.mjs [sv|en]   → shots/flerspel-<online|offline>-<språk>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv';
const PORT = 9500 + Math.floor(Math.random() * 300);
fs.mkdirSync('shots', { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch();
let fel = 0;
async function kor(offline) {
  const ctx = await br.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
  await ctx.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await ctx.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"kod":"123456","vanner":[]}' }));
  if (offline) { await ctx.route('https://appar.8bitcat.io/**', (r) => r.abort()); await ctx.route('https://*.mzstatic.com/**', (r) => r.abort()); }
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource|ERR_FAILED|appar\.8bitcat/.test(m.text())) errs.push(m.text()); });
  await pg.addInitScript(() => {
    window.__delat = [];
    navigator.share = async (d) => { window.__delat.push(d); };
    localStorage.setItem('combhollow.save', JSON.stringify({ v: 1, night: 3, done: { 1: 1, 2: 1 }, best: { 1: 3, 2: 2 }, pay: 100, seen: { guide: 1, forstaBeslut: 1, forstaAvslojad: 1 } }));
  });
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}&notch=1`);
  await pg.waitForFunction(() => window.__hm?.ready, null, { timeout: 30000 });
  await pg.waitForTimeout(1500);
  // inbjudan (vänkoden kommer från servern, som är mockad här)
  await pg.waitForFunction(() => window.__hm.G && typeof window.__hm.G.invite === 'function');
  for (let i = 0; i < 20; i++) { const ok = await pg.evaluate(async () => { const v = (await import('./js/vanner.js')).vanner; await v.hamta?.(); return !!v.kod(); }).catch(() => false); if (ok) break; await pg.waitForTimeout(300); }
  await pg.evaluate(() => window.__hm.G.invite());
  await pg.waitForTimeout(400);
  const delat = await pg.evaluate(() => window.__delat);
  const dagens = await pg.evaluate(async () => (await import('./js/share.js')).shareText({ ok: true }));
  // fler spel
  await pg.evaluate(() => { const G = window.__hm.G; G.queue.length = 0; G.close(); G.show('more'); });
  await pg.waitForTimeout(3500);
  const lista = await pg.evaluate(() => window.flerspel8.hamta({ app: 'combhollow', bundle: 'io.eightbitcat.combhollowhive', reserv: [{ id: 'x', namn: 'RESERV', url: '' }] }));
  await pg.screenshot({ path: `shots/flerspel-${offline ? 'offline' : 'online'}-${lang}.png` });
  const inb = delat[0] || {};
  const kontroller = [
    ['inbjudan delad', delat.length === 1],
    ['inbjudan: App Store-länken', inb.url === 'https://apps.apple.com/app/id6847474246'],
    ['inbjudan: koden i texten', /123456/.test(inb.text || '')],
    ['inbjudan: ingen 8bitcat.io/github.io', !/8bitcat\.(io|github)|github\.io/.test(JSON.stringify(delat))],
    ['dagens delning: App Store-länken', /https:\/\/apps\.apple\.com\/app\/id6847474246/.test(dagens) && !/8bitcat\.io|github\.io/.test(dagens)],
    [offline ? 'utan nät: reservlistan' : 'med nät: listan från servern', offline ? lista[0]?.namn === 'RESERV' : lista.length > 3 && lista.every((a) => /mzstatic/.test(a.ikon))],
    ['Combhollow Hive finns inte i listan', !lista.some((a) => a.bundle === 'io.eightbitcat.combhollowhive' || a.id === '6847474246')],
    ['inga fel i konsolen', errs.length === 0],
  ];
  console.log(`\n${offline ? 'UTAN NÄT' : 'MED NÄT'} (${lang}) – ${lista.length} spel: ${lista.slice(0, 5).map((a) => a.namn).join(', ')}`);
  console.log(`  delat: ${JSON.stringify(delat)}`);
  for (const [t, ok] of kontroller) { console.log(`  ${ok ? '✓' : '✗'} ${t}`); if (!ok) fel++; }
  if (errs.length) console.log('  fel:', errs);
  await ctx.close();
}
await kor(false);
await kor(true);
await br.close(); srv.close?.();
console.log(fel ? `\n${fel} FEL` : '\nAllt godkänt');
process.exit(fel ? 1 : 0);
