// Ljudet. Filerna i audio/sfx och audio/music görs av vår lokala AI (ACE-Step + Stable Audio, ai-ljud/ch_kedja.sh).
// Saknas en fil spelas en enkel syntton i stället, så att varje tryck alltid hörs. Musik och ljud slås av var för sig.
const KEY = 'combhollow.ljud';
const S = (() => { try { return { music: true, sfx: true, env: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { music: true, sfx: true, env: true }; } })();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ok */ } };
export const soundOn = () => S.sfx, musicOn = () => S.music, envOn = () => S.env;

let ac = null, master = null, musicGain = null, ambGain = null, envGain = null;
const bufs = new Map(), missing = new Set();
const SFX = ['klick', 'oppna', 'stang', 'fel', 'bygg', 'dropp', 'bi_ut', 'bi_hem', 'nytt_bi', 'fullt', 'blomma', 'uppgradera', 'las_upp', 'kop', 'gava', 'streak', 'dag', 'sasong', 'vinter_klar', 'vinter_miss', 'storm', 'amb_surr', 'amb_ang', 'amb_vinter'];
const MUSIC = ['var', 'sommar', 'host', 'vinter'];

function ctxOk() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(ac.destination);
      ambGain = ac.createGain(); ambGain.gain.value = 0; ambGain.connect(ac.destination);
      envGain = ac.createGain(); envGain.gain.value = envHors() ? 1 : 0; envGain.connect(ac.destination);
    } catch { return false; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return true;
}
async function loadBuf(path) {
  if (bufs.has(path)) return bufs.get(path);
  if (missing.has(path)) return null;
  try {
    const r = await fetch(path);
    // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93).
    if ((!r.ok && r.status !== 0)) throw 0;
    const b = await ac.decodeAudioData(await r.arrayBuffer());
    bufs.set(path, b);
    return b;
  } catch { missing.add(path); return null; }
}
export function preload() { if (!ctxOk()) return; for (const n of SFX) loadBuf(`audio/sfx/${n}.m4a`); }

// reservljud: korta synttoner. [vågform, frekvenser, längd per ton, styrka]
const SYN = {
  klick: ['square', [900], 0.03, 0.05], oppna: ['triangle', [330, 440], 0.05, 0.08], stang: ['triangle', [440, 330], 0.05, 0.08],
  fel: ['square', [140], 0.12, 0.08], bygg: ['triangle', [392, 523, 659], 0.06, 0.09], dropp: ['sine', [1400, 900], 0.03, 0.06],
  bi_ut: ['sawtooth', [220, 240], 0.05, 0.03], bi_hem: ['sawtooth', [240, 220], 0.05, 0.03], nytt_bi: ['triangle', [784, 988], 0.06, 0.07],
  fullt: ['square', [180, 120], 0.06, 0.08], blomma: ['sine', [659, 880], 0.07, 0.07], uppgradera: ['triangle', [523, 659, 784, 1047], 0.07, 0.09],
  las_upp: ['triangle', [523, 784, 1047, 1319], 0.09, 0.1], kop: ['triangle', [1047, 1319, 1568], 0.08, 0.1], gava: ['triangle', [523, 784, 1047, 1568], 0.08, 0.1],
  streak: ['triangle', [440, 554, 659], 0.09, 0.08], dag: ['sine', [784], 0.1, 0.05], sasong: ['triangle', [523, 659, 784], 0.12, 0.08],
  vinter_klar: ['triangle', [523, 659, 784, 1047, 1319], 0.12, 0.1], vinter_miss: ['sine', [440, 392, 330], 0.2, 0.08], storm: ['sawtooth', [70, 60, 50], 0.3, 0.05],
};
function synth(name, vol) {
  const d = SYN[name]; if (!d) return;
  const [type, freqs, len, gain] = d;
  freqs.forEach((f, i) => {
    if (!f) return;
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * len;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain * vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t0 + len * 1.8);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + len * 2);
  });
}
export function play(name, vol = 1, rate = 1) {
  if (!S.sfx || !ctxOk()) return;
  const b = bufs.get(`audio/sfx/${name}.m4a`);
  if (!b) { loadBuf(`audio/sfx/${name}.m4a`); synth(name, vol); return; }
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g); g.connect(master); src.start();
}
// figurens röst när texten skrivs fram: ett kort mummel i figurens tonläge
let lastBlip = 0;
export function blip(pitch = 'mellan') {
  if (!S.sfx || !ctxOk()) return;
  const now = performance.now();
  if (now - lastBlip < 70) return;
  lastBlip = now;
  const f = ({ lag: 150, mellan: 250, fel: 120 })[pitch] || 250;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
  o.type = pitch === 'fel' ? 'sawtooth' : 'square'; o.frequency.value = f * (0.9 + Math.random() * 0.25);
  g.gain.setValueAtTime(0.028, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.06);
}

// musik och bakgrundsljud: en slinga i taget av varje, mjuk övergång
const loops = { music: { name: null, src: null, gain: () => musicGain, vol: 0.34 }, amb: { name: null, src: null, gain: () => ambGain, vol: 0.3 } };
async function setLoop(kind, name, path) {
  const L = loops[kind];
  if (L.name === name) return;
  L.name = name;
  if (!ctxOk()) return;
  const g = L.gain(), t = ac.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.25);
  const old = L.src; L.src = null;
  if (old) setTimeout(() => { try { old.stop(); } catch { /* ok */ } }, 900);
  if (!name) return;
  const b = await loadBuf(path);
  if (!b || L.name !== name) return;
  const src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.connect(g);
  src.start(ac.currentTime + 0.6); L.src = src;
  const on = kind === 'music' ? S.music : S.sfx;
  g.gain.setTargetAtTime(on ? L.vol : 0, ac.currentTime + 0.6, 0.5);
}
export const music = (name) => setLoop('music', name, `audio/music/${name}.m4a`);
export const ambience = (name) => setLoop('amb', name, `audio/sfx/${name}.m4a`);
export function setMusic(on) { S.music = !!on; persist(); if (ac) musicGain.gain.setTargetAtTime(on && loops.music.src ? loops.music.vol : 0, ac.currentTime, 0.2); }
export function setSfx(on) { S.sfx = !!on; persist(); if (ac) ambGain.gain.setTargetAtTime(on && loops.amb.src ? loops.amb.vol : 0, ac.currentTime, 0.2); envChanged(); }
export function setEnv(on) { S.env = !!on; persist(); envChanged(); }

// ---------- miljöljud: slingor på en egen kanal under effekterna och musiken (Carls ja 16 dec, «Slingor att godkänna»).
// Kupan: surret i det ihåliga äppelträdet (bikupa, −12 dB under effekterna) och, när kupan har många bin, surret alldeles
// nära ovanpå (bikupa_nara, −14 dB vid 30 bin upp till 0 dB vid 90). Ängen: humlor i Äppelgläntan och Klöverfältet på
// sommaren (ang-humlor-1, −12 dB) och på Ljungheden sommar och höst (ang-humlor-2, −14 dB), ovanpå ängens bakgrund.
// Varje lagers gain räknas från filens ljudstyrka (LUFS), så att lagret hamnar «under» dB under effekterna (lagerVol).
// Filer med sonniss: true får inte spridas som lösa filer (.gitignore, app/build.mjs) och finns bara i App Store-bygget,
// i app-skalet utanför självuppdateringen (tillägget Miljo, HANDOVER «Inför nästa bygge»). Saknas filen tar lagret
// nästa kandidat (CC0-humlorna som reserv för kupan) eller hoppas över.
// ENV_V = gain för ett lager 12 dB under effekterna med en fil på −23,1 LUFS. Mätt med tools/prov-mix.mjs (BESLUT.md 17 dec).
export const ENV_V = 0.88;   // startvärdet 0,3 gav kupan 21,3 dB under effekterna (medianen −15,5 dB), +9,3 dB till målet 12
const ENV = {
  kupa: [
    { id: 'kupa', under: 12, in: 2, val: [{ f: 'bikupa', lufs: -18.0, sonniss: true }, { f: 'ang-humlor-1', lufs: -26.5, under: 18 }] },
    { id: 'nara', under: 26, in: 2, dyn: true, val: [{ f: 'bikupa_nara', lufs: -18.0, sonniss: true }] },
  ],
  ang: [{ id: 'humlor', under: 12, in: 2, val: [{ f: 'ang-humlor-1', lufs: -26.5 }] }],
  hed: [{ id: 'humlor', under: 14, in: 2, val: [{ f: 'ang-humlor-2', lufs: -28.1 }] }],
};
// surret alldeles nära: tyst under 30 bin, sedan −14 dB (under kupans −12, alltså 26 under effekterna) upp till 0 dB vid 90
export const naraDb = (bin) => (bin < 30 ? null : -14 + 14 * Math.min(1, (bin - 30) / 60));
const lagerVol = (under, lufs) => ENV_V * 10 ** ((12 - under - 23.1 - lufs) / 20);
const envPath = (f) => `audio/miljo/${f}.m4a`;
// App Store-bygget (från nästa bygge): tillägget Miljo svarar med mappen i app-skalet där Sonniss-slingorna ligger
let skalMapp = null;   // löftet frågas en gång och delas av alla lager (de laddas samtidigt)
async function sonnissPath(f) {
  skalMapp ||= (async () => {
    try { const P = window.Capacitor?.Plugins?.Miljo; if (P?.sokvag) { const r = await P.sokvag(); if (r?.sokvag) return String(r.sokvag).replace(/\/?$/, '/'); } } catch { /* webben, äldre byggen */ }
    return null;
  })();
  const mapp = await skalMapp;
  if (mapp && window.Capacitor?.convertFileSrc) return window.Capacitor.convertFileSrc('file://' + mapp.replace(/^file:\/\//, '') + f + '.m4a');
  return envPath(f);
}
const envLayers = new Map();   // id → { src, g, f, v, bas }
let envName, envGen = 0, naraNu = null;
const envHors = () => S.sfx && S.env;
export async function miljo(name) {
  name = name || null;
  if (envName === name) return;
  if (!ctxOk()) return;
  envName = name;
  const gen = ++envGen;
  // tona ut det som spelar (1,5 s) och släpp bufferten om nästa läge inte har samma fil
  const nya = new Set((ENV[name] || []).flatMap((l) => l.val.map((v) => v.f)));
  for (const [id, L] of envLayers) {
    const t = ac.currentTime;
    L.g.gain.cancelScheduledValues(t); L.g.gain.setValueAtTime(L.g.gain.value, t); L.g.gain.linearRampToValueAtTime(0, t + 1.5);
    setTimeout(() => { try { L.src.stop(); } catch { /* ok */ } if (!nya.has(L.f) && ![...envLayers.values()].some((x) => x.f === L.f)) { for (const k of [...bufs.keys()]) if (k.includes(`/miljo/${L.f}.m4a`)) bufs.delete(k); } }, 1700);
    envLayers.delete(id);
  }
  await Promise.all((ENV[name] || []).map(async (lager) => {
    for (const v of lager.val) {
      const b = await loadBuf(v.sonniss ? await sonnissPath(v.f) : envPath(v.f));
      if (gen !== envGen) return;
      if (!b) continue;
      const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.05;
      const bas = lagerVol(v.under ?? lager.under, v.lufs);
      const vol = lager.dyn ? (naraNu == null ? 0 : bas * 10 ** ((naraNu + 14) / 20)) : bas;
      src.buffer = b; src.loop = true; src.connect(g); g.connect(envGain);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + lager.in);
      src.start(t, Math.random() * b.duration);   // slumpat ställe i slingan, så att den inte låter likadant varje gång
      envLayers.set(lager.id, { src, g, f: v.f, v: vol, bas, dyn: !!lager.dyn });
      return;
    }
  }));
}
// antalet bin styr surret alldeles nära (tonas över 2 s)
export function miljoBin(bin) {
  const d = naraDb(bin);
  if (d === naraNu) return;
  naraNu = d;
  const L = envLayers.get('nara');
  if (!L || !ac) return;
  L.v = d == null ? 0 : L.bas * 10 ** ((d + 14) / 20);
  const t = ac.currentTime;
  L.g.gain.cancelScheduledValues(t); L.g.gain.setValueAtTime(L.g.gain.value, t); L.g.gain.linearRampToValueAtTime(L.v, t + 2);
}
function envChanged() { if (ac) envGain.gain.setTargetAtTime(envHors() ? 1 : 0, ac.currentTime, 0.3); }
// iOS: ljudet får starta först efter ett tryck
export function unlock() { if (ctxOk()) preload(); }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
export const _sound = {
  SFX, MUSIC, ENV,
  nodes: () => ({ ac, master, musicGain, ambGain, envGain }),
  env: () => ({ name: envName, on: envHors(), nara: naraNu, lager: [...envLayers].map(([id, L]) => ({ id, f: L.f, v: L.v, gain: L.g.gain.value })) }),
  envNodes: () => Object.fromEntries([...envLayers].map(([id, L]) => [id, L.g])),
  music: () => loops.music.name,
  amb: () => loops.amb.name,
};
