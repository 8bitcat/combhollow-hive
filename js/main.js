// Combhollow Hive – start och huvudloop.
import { cv, ctx, V, resize, PAL, rect } from './gfx.js';
import { text } from './font.js';
import { initInput, begin, end } from './ui.js';
import { G, drawToast, drawTalk, say1, queenSays, talking } from './app.js';
import { L } from './i18n.js';
import { S, isNew, persist, markDay, step, catchUp, season, giftReady, maybeStarter, starterOn, winterNeed, caps, owns, level, streakNow, nick, hiveCode } from './state.js';
import { QUEEN_LINES, LEVELS, ZONES, CELLS, BUILD_ORDER } from './data.js';
import { gcStart, gcPoang } from './gamecenter.js';
import * as ST from './state.js';
import { drawHive, drawMeadow, drawModal, drawGuide, drawBanner, onEvent, goHive, goMeadow, valjZon, productName, miljoNu } from './screens.js';
import { unlock, music, ambience, miljo, miljoBin } from './sound.js';
import { startShop } from './shop.js';
import { startNotify, canAsk } from './notify.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appupdate.js';
import { shareInvite } from './share.js';
import { vanner } from './vanner.js';
import { VERSION, STATS_APP } from './config.js';

try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false, ...(S.t0 ? { forsta: new Date(S.t0).toISOString().slice(0, 10) } : {}) }); } catch { /* ingen statistik */ }
startaAppuppdatering();
// G4: A/B-variant per installation (b erbjuder nektardroppen tidigare); skickas en gång till statistiken
if (S.ab !== 'a' && S.ab !== 'b') { S.ab = Math.random() < 0.5 ? 'a' : 'b'; persist(); }
if (!S.seen.ab) { S.seen.ab = 1; persist(); try { window.stats8?.h('ab_' + S.ab); } catch { /* ingen statistik */ } }
const visaInfo = () => appinfo().then((i) => { G.appinfo = [i.app && `app ${i.app}`, i.vantar && `→ ${i.vantar}`].filter(Boolean).join(' '); }).catch(() => {});
visaInfo(); vidAppinfo(visaInfo);

G.invite = () => { const k = vanner.kod(); if (!k) { say1(L(['No connection to the server right now.', 'Ingen kontakt med servern just nu.']), 'bad'); return; } shareInvite(k); G.st8('bjud_in'); };
const musicFor = () => ['var', 'sommar', 'host'][season()];

// ---------- guiden: 1 Bygg → 2 Vaxverkstad → 3 Ängen → 4 + maskrosor → 5 tillbaka → 6 vintermålet ----------
G.guide = 0;
G.guideNext = (n) => {
  G.guide = n; S.guide = n; persist();
  if (!S.seen.guide && n >= 2 && n <= 7) G.st8('intro_steg_' + (n - 1));   // var i guiden folk slutar (rapporten 18 dec, p1)
  if (n > 6) { G.guide = 0; S.seen.guide = 1; S.guide = 0; persist(); G.st8('intro_klar'); if (canAsk()) G.show('notis'); }
};
G.guideSkip = () => { G.guide = 0; S.guide = 0; S.seen.guide = 1; persist(); G.st8('intro_hoppad'); };
G.guideRestart = () => { G.go('hive'); G.guide = 1; };

// ---------- årstider och vinter ----------
// m4: en sak i taget när årstiden byts – drottningen, sedan lappen om ängen, sist ett erbjudande
const efterLapp = () => { const m = G.wiltMsg; G.wiltMsg = null; if (m) say1(m); setTimeout(maybeNectar, m ? 3000 : 400); };
G.onSeason = (s) => {
  music(musicFor());
  // a5: först banderollen «Hösten är här» (1,6 s), sedan drottningen
  if (!document.hidden && G.screen !== 'none') { G.banner = { s, t: G.t }; setTimeout(() => queenSays([QUEEN_LINES[s][S.year % 2]], efterLapp), 1600); } else efterLapp();
};
G.onWinter = (r) => {
  if (r.ok) {
    music('vinter'); G.st8('vinter_klar_' + r.year);
    if (r.year === 1) G.st8('forsta_vinst');
    happyMoment('vinter', S.days.length);
    vanner.rapportera({ dag: new Date().toISOString().slice(0, 10), rang: rang(), streak: streakNow(), kupa: hiveCode() });
  } else G.st8('vinter_miss');
};
// m5: vid ett nytt år säger drottningen vad som öppnats (ny äng, ny cell), och en pil pekar dit en gång
function nyttIAr() {
  if (S.seen.nyhet === S.year) return null;
  const celler = BUILD_ORDER.filter((k) => CELLS[k].from === S.year && ST.typeOpen(k)), angar = ZONES.filter((z) => z.year === S.year && ST.zoneOpen(z.id));
  const dekor = Object.keys(ST.DECOR).filter((k) => ST.DECOR[k].year === S.year);   // s5: årets nya dekor nämns också
  if (!celler.length && !angar.length && !dekor.length) return null;
  S.seen.nyhet = S.year; persist();
  const namn = [...angar.map((z) => L(z.name)), ...celler.map((k) => L(CELLS[k].name)), ...dekor.map((k) => L(ST.DECOR[k].name))];
  if (!celler.length && !angar.length) return { rad: L(['New this year: {0}!', 'Nytt i år: {0}!'], namn.join(', ')), tab: null, msg: null };
  return { rad: L(['New this year: {0}!', 'Nytt i år: {0}!'], namn.join(', ')), tab: angar.length ? 'meadow' : 'build', msg: angar.length ? L(['New meadow: {0}', 'Ny äng: {0}'], L(angar[0].name)) : L(['New cell to build: {0}', 'Ny cell att bygga: {0}'], L(CELLS[celler[0]].name)) };
}
G.onSpring = () => {
  music(musicFor());
  const ny = nyttIAr();
  queenSays(ny ? [QUEEN_LINES[0][S.year % 2], ny.rad] : [QUEEN_LINES[0][S.year % 2]], () => {
    if (ny?.tab) G.nyhet = { tab: ny.tab, msg: ny.msg, t: G.t };
    if (maybeStarter()) G.show('starter');   // m4: erbjudandet efter drottningen
  });
};
const rapporteraNu = () => { const w = ST.weekHoney(); return vanner.rapportera({ dag: new Date().toISOString().slice(0, 10), rang: rang(), streak: streakNow(), kupa: hiveCode(), vh: w.h, vk: w.k }).catch?.(() => {}); };
const rang = () => S.year * 100 + level();   // talet blir text på läsarens språk (screens.js rangText)
// en droppe nektar: en gång per år, på hösten, när förrådet rymmer målet och honungen nästan räcker
function maybeNectar() {
  const need = winterNeed(), f = S.res.honey / need;
  if (season() === 2 && f >= (S.ab === 'b' ? 0.6 : 0.75) && f < 1 && caps().honey >= need && S.seen.nectar !== S.year) { S.seen.nectar = S.year; persist(); G.show('nectar'); G.st8('erbjudande_visat'); G.st8('erbjudande_visat:nectar'); }
}

// ---------- start ----------
let ready = false, unlocked = false, envT = 0, lastLevel = level();
resize(); initInput(cv);
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
const firstTouch = () => { unlock(); unlocked = true; if (ready) { music(musicFor()); ambience(G.screen === 'meadow' ? 'amb_ang' : 'amb_surr'); } window.removeEventListener('pointerdown', firstTouch); };
window.addEventListener('pointerdown', firstTouch);

function welcomeBack() {
  const r = catchUp();
  if (r && (r.honey > 0 || r.bees > 0 || r.wax > 0)) G.show('welcome', r);
}
// s6: evenemanget presenteras av drottningen en gång (när inga rutor är öppna), och fliken Ängen får en pil
function eventIntro() {
  const e = ST.eventNow();
  if (!e || S.seen.event === e.id || G.guide || !S.seen.guide) return;
  if (G.modal || talking()) { setTimeout(eventIntro, 1500); return; }
  S.seen.event = e.id; persist(); G.st8('evenemang_' + e.id);
  queenSays([`${L(e.name)}! ${L(e.text)}`], () => { valjZon(ZONES.findIndex((z) => z.id === e.zone)); G.nyhet = { tab: 'meadow', msg: L(e.name), t: G.t }; });
}
function boot() {
  ready = true;
  markDay();
  startShop((k) => { if (k) G.show('reward', { icon: 'check', title: productName(k), body: L(['Thank you! Your purchase is ready.', 'Tack! Ditt köp är klart.']) }); });
  startNotify(() => { G.go('hive'); });
  ambience('amb_surr');
  if (isNew || !S.seen.guide) { G.guide = S.guide || 1; persist(); }
  else {
    welcomeBack();
    if (giftReady()) G.show('gift');
    if (starterOn() && S.seen.starterShown !== S.sessions) { S.seen.starterShown = S.sessions; persist(); G.show('starter'); G.st8('erbjudande_visat'); G.st8('erbjudande_visat:starter'); }
    else if (maybeStarter()) G.show('starter');
    setTimeout(eventIntro, 1200);
  }
  rapporteraNu();
  // s7: Game Center – logga in tyst och skicka bästa årets honung och kupans storlek vid start och var 10:e minut
  const gcNu = () => { gcPoang('honey', S.yhBest); gcPoang('hive', ST.cellCount()); };
  gcStart().then(gcNu);
  setInterval(() => { if (!document.hidden) { rapporteraNu(); gcNu(); } }, 10 * 60e3);   // s4: veckans honung till vännerna var 10:e minut
  // djuplänk combhollow://v/<kod> lägger till en kompis
  try {
    const App = window.Capacitor?.Plugins?.App;
    App?.addListener?.('appUrlOpen', async (e) => { const ev = ST.eventNow(); if (ev && String(e?.url || '').includes(ev.id)) { G.close(); valjZon(ZONES.findIndex((z) => z.id === ev.zone)); goMeadow(); return; }   // s6: länken från App Store-händelsen
      const k = vanner.kodUrLank?.(e?.url || ''); if (!k) return; const res = await vanner.laggTill(k); if (res?.ok) { say1(L(['Friend added!', 'Vän tillagd!'])); G.show('friends'); } });
  } catch { /* ok */ }
}
// appen tillbaka från bakgrunden: räkna in tiden borta
document.addEventListener('visibilitychange', () => { if (!document.hidden && ready) { welcomeBack(); markDay(); if (giftReady() && !G.modal) G.show('gift'); setTimeout(eventIntro, 1200); } else if (document.hidden) { S.last = Date.now(); persist(); } });
boot();

let last = performance.now(), saveT = 0;
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; G.t += dt;
  ctx.imageSmoothingEnabled = false;
  if (ready && !document.hidden) {
    // simuleringen går alltid (även bakom rutor), utom medan vinterrutan visas
    if (G.modal !== 'winter' && G.modal !== 'ability') step(dt, onEvent);
    saveT += dt; if (saveT > 5) { saveT = 0; persist(); }
    // miljöljudet följer skärmen, ängens flik, årstiden och antalet bin (efter första trycket, som iOS kräver)
    envT += dt; if (unlocked && envT > 0.4) { envT = 0; miljoBin(S.bees); miljo(miljoNu()); }
    const lv = level(); if (lv > lastLevel) { lastLevel = lv; G.show('reward', { icon: 'hive', title: L(LEVELS[lv].name), body: L(['Your hive has grown! New level: {0}.', 'Kupan har vuxit! Ny nivå: {0}.'], L(LEVELS[lv].name)) }); happyMoment('niva', S.days.length); G.st8('niva_' + lv); }
  }
  begin();
  if (!ready) { rect(ctx, 0, 0, V.W, V.H, PAL.bk4); text(ctx, 'COMBHOLLOW HIVE', V.W / 2, V.H / 2, { align: 'c', color: PAL.g2 }); }
  else {
    if (G.screen === 'meadow') drawMeadow(ctx, dt); else drawHive(ctx, dt);
    drawBanner(ctx);
    if (G.modal) drawModal(ctx);
    drawGuide(ctx, talking());
    drawTalk(ctx);
    drawToast(ctx);
  }
  end();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// för proven (tools/*.mjs)
window.__ch = Object.assign(window.__ch || {}, { ST, G, S, V, persist, step, catchUp, goHive, goMeadow, valjZon, miljoNu, ZONES, nick, get ready() { return ready; }, talking });
