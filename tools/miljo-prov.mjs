// Prov för miljöljudet (js/sound.js ENV, screens.js miljoNu): node tools/miljo-prov.mjs  → MILJÖPROV GODKÄNT, status 0.
// Tre lägen, alla med iPhones filserversvar (status 0, ok = false):
//  «skal»  = nästa App Store-bygge: Sonniss-slingorna ligger i app-skalet och nås via tillägget Miljo (låtsat här),
//            aldrig via audio/miljo/.
//  «paket» = webben och självuppdateringen: Sonniss-slingorna saknas, kupan faller tillbaka på CC0-humlorna.
//  «lokal» = utvecklingsservern, där filerna ligger i audio/miljo/ (som .gitignore håller utanför repot).
// Kollar också att Sonniss-filerna står i .gitignore, inte är incheckade och inte hamnar i app/www (paketet).
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SONNISS = ['bikupa', 'bikupa_nara'];
let fel = 0;
const koll = (ok, txt) => { console.log(`${ok ? '✓' : '✗'} ${txt}`); if (!ok) fel++; };
const PORT = 9500 + (process.pid % 200), srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function lage(namn) {
  console.log(`\n— ${namn}`);
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const hamtat = [];
  ctx.on('request', (q) => { if (/\.m4a/.test(q.url())) hamtat.push(q.url()); });
  if (namn !== 'lokal') await ctx.route(/\/audio\/miljo\/(bikupa|bikupa_nara)\.m4a/, (r) => r.fulfill({ status: 404, body: '' }));
  if (namn === 'skal') {
    // app-skalets mapp serveras som /_skal/miljo/ (i appen: capacitor://localhost/_capacitor_file_/…/miljo/)
    await ctx.route(/\/_skal\/miljo\/([a-z_\-0-9]+)\.m4a/, (r) => {
      const f = path.join(ROOT, 'audio', 'miljo', path.basename(new URL(r.request().url()).pathname));
      return fs.existsSync(f) ? r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: 'audio/mp4' }) : r.fulfill({ status: 404, body: '' });
    });
    await ctx.addInitScript((port) => {
      window.Capacitor = { convertFileSrc: (u) => `http://127.0.0.1:${port}/_skal` + u.replace(/^file:\/\/\/skal/, ''), Plugins: { Miljo: { sokvag: async () => ({ sokvag: '/skal/miljo/' }) } } };
    }, PORT);
  }
  await ctx.addInitScript(() => {
    const f0 = window.fetch.bind(window);
    window.fetch = async (u, o) => {
      const r = await f0(u, o);
      if (!/\.m4a(\?|$)/.test(String(u))) return r;
      const buf = r.ok ? await r.arrayBuffer() : new ArrayBuffer(0);
      return { ok: false, status: 0, arrayBuffer: async () => buf };
    };
  });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
  await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 20000 });
  await pg.evaluate(async () => { localStorage.removeItem('combhollow.ljud'); window.__snd = await import('/js/sound.js'); const c = window.__ch; c.G.guide = 0; c.G.modal = null; c.S.bees = 10; c.goHive(); });
  await pg.mouse.click(5, 5);
  const env = () => pg.evaluate(() => window.__snd._sound.env());
  const vanta = async (fn, ms = 8000) => { const t = Date.now(); let e; while (Date.now() - t < ms) { e = await env(); if (fn(e)) return e; await pg.waitForTimeout(150); } return e; };
  const sonniss = namn !== 'paket';

  // kupan
  let e = await vanta((x) => x.name === 'kupa' && x.lager.some((l) => l.id === 'kupa') && (!sonniss || x.lager.some((l) => l.id === 'nara')));
  const kupa = e.lager.find((l) => l.id === 'kupa');
  koll(kupa?.f === (sonniss ? 'bikupa' : 'ang-humlor-1'), `kupan spelar ${kupa?.f} (gain ${kupa?.v?.toFixed(3)})`);
  const nara0 = e.lager.find((l) => l.id === 'nara');
  koll(sonniss ? nara0 && nara0.v === 0 : !nara0, sonniss ? `10 bin: surret alldeles nära tyst (gain ${nara0?.v})` : 'utan Sonniss: inget surr alldeles nära');
  if (sonniss) {
    await pg.evaluate(() => { window.__ch.S.bees = 60; });
    e = await vanta((x) => x.nara === -7);
    const n60 = e.lager.find((l) => l.id === 'nara');
    await pg.evaluate(() => { window.__ch.S.bees = 120; });
    e = await vanta((x) => x.nara === 0);
    const n120 = e.lager.find((l) => l.id === 'nara'), k = e.lager.find((l) => l.id === 'kupa');
    koll(n60 && n120 && Math.abs(20 * Math.log10(n120.v / n60.v) - 7) < 0.01, `surret nära följer bina: 60 bin ${e && n60 ? (20 * Math.log10(n60.v / n120.v)).toFixed(1) : '?'} dB, 120 bin 0 dB`);
    koll(Math.abs(20 * Math.log10(n120.v / k.v)) < 0.01, 'surret nära vid fullt = samma nivå som kupan (0 dB)');
  }
  // ängen
  const ang = async (zon, sasong, aret = 4) => {
    await pg.evaluate(([zon, sasong, aret]) => { const c = window.__ch; c.S.year = aret; c.S.yt = sasong * 360 + 180; c.valjZon(zon); if (c.G.screen !== 'meadow') c.goMeadow(); c.G.modal = null; }, [zon, sasong, aret]);
    await pg.waitForTimeout(700);
    return vanta((x) => x.name !== 'kupa' && x.lager.length === (x.name ? 1 : 0), 20000);
  };
  e = await ang(0, 1); koll(e.name === 'ang' && e.lager[0]?.f === 'ang-humlor-1', `Äppelgläntan sommar: ${e.name} ${e.lager.map((l) => l.f)}`);
  e = await ang(1, 1); koll(e.name === 'ang' && e.lager[0]?.f === 'ang-humlor-1', `Klöverfältet sommar: ${e.name} ${e.lager.map((l) => l.f)}`);
  e = await ang(0, 0); koll(e.name === null && !e.lager.length, `Äppelgläntan vår: tyst (${e.name})`);
  e = await ang(2, 1); koll(e.name === null, `Lindallén sommar: inga humlor (${e.name})`);
  e = await ang(3, 1); koll(e.name === 'hed' && e.lager[0]?.f === 'ang-humlor-2', `Ljungheden sommar: ${e.name} ${e.lager.map((l) => l.f)}`);
  e = await ang(3, 2); koll(e.name === 'hed', `Ljungheden höst: ${e.name}`);
  e = await ang(3, 0); koll(e.name === null, `Ljungheden vår: tyst (${e.name})`);
  e = await ang(3, 1, 1); koll(e.name === null, `Ljungheden låst år 1: tyst (${e.name})`);
  const hum1 = (await ang(0, 1)).lager[0].v, hum2 = (await ang(3, 1)).lager[0].v;
  koll(true, `nivåer: humlor-1 gain ${hum1.toFixed(3)}, humlor-2 gain ${hum2.toFixed(3)}`);
  const amb = await pg.evaluate(() => window.__snd._sound.amb());
  koll(amb === 'amb_ang', `ängens bakgrund ligger kvar under humlorna (${amb})`);
  // reglagen
  const envG = () => pg.evaluate(() => window.__snd._sound.nodes().envGain.gain.value);
  await pg.evaluate(() => window.__snd.setEnv(false)); await pg.waitForTimeout(1500);
  koll((await envG()) < 0.02, `Miljöljud av: kanalen ${(await envG()).toFixed(3)}`);
  await pg.evaluate(() => window.__snd.setEnv(true)); await pg.waitForTimeout(1500);
  koll((await envG()) > 0.98, `Miljöljud på: kanalen ${(await envG()).toFixed(3)}`);
  await pg.evaluate(() => window.__snd.setSfx(false)); await pg.waitForTimeout(1500);
  koll((await envG()) < 0.02, `Ljud av stänger också miljöljudet: ${(await envG()).toFixed(3)}`);
  await pg.evaluate(() => window.__snd.setSfx(true));
  // tillbaka till kupan
  await pg.evaluate(() => window.__ch.goHive());
  e = await vanta((x) => x.name === 'kupa' && x.lager.length >= 1);
  koll(e.name === 'kupa', `tillbaka i kupan: ${e.lager.map((l) => l.f)}`);
  // var filerna hämtades
  const sonHamt = hamtat.filter((u) => SONNISS.some((s) => u.includes(`/${s}.m4a`)));
  if (namn === 'skal') koll(sonHamt.length > 0 && sonHamt.every((u) => u.includes('/_skal/miljo/')), `Sonniss hämtas bara från app-skalet: ${sonHamt.map((u) => u.replace(/^.*\/\/[^/]+/, '')).join(', ')}`);
  if (namn === 'lokal') koll(sonHamt.every((u) => u.includes('/audio/miljo/')), 'lokalt hämtas Sonniss från audio/miljo/');
  // inställningarna
  await pg.evaluate(() => { window.__ch.G.show ? window.__ch.G.show('settings') : (window.__ch.G.modal = 'settings'); });
  await pg.waitForTimeout(500);
  fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
  await pg.screenshot({ path: path.join(ROOT, 'shots', `miljo-installningar-${namn}.png`) });
  koll(!errs.length, `inga sidfel${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await ctx.close();
}
for (const l of ['skal', 'paket', 'lokal']) await lage(l);
await br.close(); srv.close();

console.log('\n— repot och paketet');
const ign = SONNISS.map((f) => { try { execFileSync('git', ['check-ignore', '-q', `audio/miljo/${f}.m4a`], { cwd: ROOT }); return true; } catch { return false; } });
koll(ign.every(Boolean), 'Sonniss-filerna står i .gitignore');
const sparade = execFileSync('git', ['ls-files', 'audio/miljo'], { cwd: ROOT, encoding: 'utf8' });
koll(!SONNISS.some((f) => sparade.includes(`${f}.m4a`)), 'ingen Sonniss-fil är incheckad');
execFileSync(process.execPath, [path.join(ROOT, 'app', 'build.mjs')], { cwd: ROOT, stdio: 'ignore' });
const www = fs.readdirSync(path.join(ROOT, 'app', 'www', 'audio', 'miljo'));
koll(!SONNISS.some((f) => www.includes(`${f}.m4a`)) && www.includes('ang-humlor-1.m4a') && www.includes('ang-humlor-2.m4a'), `app/www/audio/miljo: ${www.join(', ')}`);
console.log(fel ? `MILJÖPROV UNDERKÄNT (${fel} fel)` : 'MILJÖPROV GODKÄNT');
process.exit(fel ? 1 : 0);
