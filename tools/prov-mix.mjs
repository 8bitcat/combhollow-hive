// Mäter mixen med miljöljudet: node tools/prov-mix.mjs [--sek 60] [--lage kupa,kupa-full,ang,hed]
// Spelar spelets vanliga effekter (klick, öppna, stäng, bygg, blomma, dropp, bi ut/hem …) i en minut per läge och mäter
// effektbussen, musikbussen och miljöbussen, plus varje miljölager, med ungefärlig K-vägning (högpass 38 Hz + hylla
// +4 dB från 1,5 kHz, som i LUFS) i fönster om cirka 43 ms. Effekterna mäts som toppen per slag (median över slagen),
// miljön och musiken som medelnivå.
// Mål (Carls ja 16 dec): kupan och humlorna i gläntan 12 dB under effekterna, humlorna på heden 14 dB (±2 dB). Hela
// miljön 10–14 dB under effekterna. Surret alldeles nära ligger 14 dB under kupan vid 30 bin och lika starkt vid 90+.
// Kräver Sonniss-filerna i audio/miljo/ (lokalt, utanför repot).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const SEK = +arg('sek', 60), LAGEN = arg('lage', 'kupa,kupa-full,ang,hed').split(',');
const PORT = 9300 + (process.pid % 150), srv = await startServer(PORT);
let br; try { br = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); } catch { br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); }
const db = (p) => 10 * Math.log10(Math.max(p, 1e-12));
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
let ok = true;
const MAL = { kupa: { kupa: 12, helt: [10, 14] }, 'kupa-full': { helt: [7, 14] }, ang: { humlor: 12, helt: [10, 14] }, hed: { humlor: 14, helt: [12, 16] } };

for (const lage of LAGEN) {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const pg = await ctx.newPage();
  await pg.goto(`http://127.0.0.1:${PORT}/?lang=sv`);
  await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 30000 });
  await pg.evaluate(async (lage) => {
    localStorage.removeItem('combhollow.ljud'); window.__snd = await import('/js/sound.js');
    const c = window.__ch; c.G.guide = 0; c.G.modal = null; c.S.year = 4; c.S.yt = 540;   // sommar år 4
    c.S.bees = lage === 'kupa-full' ? 120 : 10;
    if (lage === 'ang' || lage === 'hed') { c.valjZon(lage === 'ang' ? 0 : 3); c.goMeadow(); } else c.goHive();
  }, lage);
  await pg.mouse.click(5, 5);
  const namn = lage.startsWith('kupa') ? 'kupa' : lage, n = lage === 'kupa-full' ? 2 : 1;
  await pg.waitForFunction(([namn, n]) => { const e = window.__snd._sound.env(); return e.name === namn && e.lager.length >= n; }, [namn, n], { timeout: 30000 });
  await pg.waitForTimeout(5000);   // effekterna laddade, lagren intonade
  const ut = await pg.evaluate(async (SEK) => {
    const s = window.__snd._sound, { ac, master, envGain, musicGain, ambGain } = s.nodes(), lag = s.envNodes();
    window.__ch.S.bees = window.__ch.S.bees;   // oförändrat under mätningen
    const tap = (node) => {
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38;
      const sh = ac.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 1500; sh.gain.value = 4;
      const an = ac.createAnalyser(); an.fftSize = 2048; node.connect(hp); hp.connect(sh); sh.connect(an);
      const x = new Float32Array(an.fftSize);
      return () => { an.getFloatTimeDomainData(x); let q = 0; for (let i = 0; i < x.length; i++) q += x[i] * x[i]; return q / x.length; };
    };
    const m = { sfx: tap(master), env: tap(envGain), musik: tap(musicGain), amb: tap(ambGain) };
    for (const [id, g] of Object.entries(lag)) m[id] = tap(g);
    const R = Object.fromEntries(Object.keys(m).map((k) => [k, []]));
    const iv = setInterval(() => { const t = ac.currentTime; for (const k in m) R[k].push([t, m[k]()]); }, 20);
    const ORD = ['klick', 'oppna', 'bi_ut', 'stang', 'blomma', 'klick', 'bygg', 'dropp', 'bi_hem', 'nytt_bi', 'oppna', 'uppgradera', 'fel', 'gava', 'stang', 'las_upp', 'streak', 'kop'];
    const slag = [], t0 = ac.currentTime;
    await new Promise((r) => setTimeout(r, 2000));
    for (let i = 0; ac.currentTime - t0 < SEK - 2; i++) { const nm = ORD[i % ORD.length]; slag.push([nm, ac.currentTime]); window.__snd.play(nm); await new Promise((r) => setTimeout(r, 1500)); }
    clearInterval(iv);
    return { R, slag, env: s.env(), musik: s.music(), amb: s.amb() };
  }, lage === 'kupa' ? SEK : Math.max(20, SEK / 2));
  await ctx.close();
  const medel = (k) => db(ut.R[k].reduce((q, r) => q + r[1], 0) / ut.R[k].length);
  const per = {};
  for (const [nm, t] of ut.slag) { const w = ut.R.sfx.filter((r) => r[0] >= t && r[0] < t + 0.7).map((r) => r[1]); if (w.length) (per[nm] ||= []).push(db(Math.max(...w))); }
  const rad = Object.entries(per).map(([nm, v]) => [nm, med(v)]).sort((a, b) => b[1] - a[1]);
  const effMed = med(rad.map((r) => r[1])), effMin = Math.min(...rad.map((r) => r[1]));
  console.log(`\n— ${lage}: ${ut.env.lager.map((l) => `${l.id}=${l.f} gain ${l.v.toFixed(3)}`).join(', ')} · musik ${ut.musik} · bakgrund ${ut.amb} · ${ut.R.sfx.length} fönster`);
  console.log(`  effekter: median ${effMed.toFixed(1)} dB, svagaste ${effMin.toFixed(1)} dB (${rad.map(([nm, v]) => `${nm} ${v.toFixed(1)}`).join(', ')})`);
  const envM = medel('env'), helt = effMed - envM, [lo, hi] = MAL[lage].helt;
  console.log(`  ${helt >= lo && helt <= hi ? '✓' : '✗'} hela miljön ${envM.toFixed(1)} dB: ${helt.toFixed(1)} dB under medianeffekten (mål ${lo}–${hi}), svagaste effekten ${(effMin - envM).toFixed(1)} dB över`);
  if (helt < lo || helt > hi) ok = false;
  console.log(`  musiken ${medel('musik').toFixed(1)} dB (${(medel('musik') - envM).toFixed(1)} dB över miljön) · ängens bakgrund ${medel('amb').toFixed(1)} dB`);
  for (const id of Object.keys(ut.R).filter((k) => !['sfx', 'env', 'musik', 'amb'].includes(k))) {
    const d = effMed - medel(id), mal = MAL[lage][id];
    const bra = mal == null || Math.abs(d - mal) <= 2; if (!bra) ok = false;
    console.log(`  ${bra ? '✓' : '✗'} ${id.padEnd(6)} ${medel(id).toFixed(1)} dB: ${d.toFixed(1)} dB under medianeffekten${mal != null ? ` (mål ${mal})` : ''}`);
  }
}
await Promise.race([br.close(), new Promise((r) => setTimeout(r, 5000))]); srv.close();
console.log(ok ? '\nMIXPROV GODKÄNT' : '\nMIXPROV UNDERKÄNT');
process.exit(ok ? 0 : 1);
