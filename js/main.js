// Hollowmere – start och huvudloop.
import { cv, ctx, V, resize, PAL, rect, crt, glow } from './gfx.js';
import { text } from './font.js';
import { initInput, begin, end, scrollTo } from './ui.js';
import { G, drawTalk, drawToast, say1, talking } from './app.js';
import { L } from './i18n.js';
import { S, isNew, persist, markDay, streakNow, today, owns, bumpStreak, finishNight, failNight, missionEvent, findLost, eventOn, lakeOpen } from './state.js';
import { LAST_NIGHT, SECRET_NIGHT, FREE_NIGHTS, LAKE_FIRST, LAKE_LAST, LAKE_FREE, isLake, WHATS_NEW } from './data.js';
import { gcStart, gcCheck } from './gamecenter.js';
import { drawHome, drawBook, drawModal, playNight, goHome } from './screens.js';
import { N, update, drawNight, startNight, nightClock, lay, _prov, mission } from './night.js';
import { unlock, music, ambience, play } from './sound.js';
import { startShop } from './shop.js';
import { startNotify, canAsk } from './notify.js';
import { happyMoment } from './rate.js';
import { startaAppuppdatering, appinfo, vidAppinfo } from './appupdate.js';
import { shareDaily, shareInvite } from './share.js';
import { vanner } from './vanner.js';
import { productName } from './screens.js';
import { VERSION, STATS_APP } from './config.js';

try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
startaAppuppdatering();
const visaInfo = () => appinfo().then((i) => { G.appinfo = [i.app && `app ${i.app}`, i.vantar && `→ ${i.vantar}`].filter(Boolean).join(' '); }).catch(() => {});
visaInfo(); vidAppinfo(visaInfo);

G.share = (d) => shareDaily(d);
G.invite = () => { const k = vanner.kod(); if (!k) { say1(L(['No connection to the server right now.', 'Ingen kontakt med servern just nu.']), 'bad'); return; } shareInvite(k); G.st8('bjud_in'); };

// gryningen: spara, lön, berättelse, erbjudanden och betygsfrågan i ett glatt ögonblick
G.onDawn = (n) => {
  if (n.daily) return;
  // Sjöflygeln öppnar: dubbel lön i Sjöflygeln under händelsen
  const bonus = isLake(n.n) && eventOn() ? Math.max(0, n.pay) : 0;
  const fr = finishNight(n.n, n.stars, n.pay + bonus, n.mistakes);
  if (n.n === 1 && fr.first) G.st8('forsta_vinst');
  G.st8(isLake(n.n) ? `sjo_${n.n - LAKE_FIRST + 1}_klar` : `natt_${Math.min(n.n, 21)}_klar`);
  mission('nights'); if (n.stars === 3) mission('perfect'); if (isLake(n.n)) mission('lake');
  const found = findLost(n.n);
  if (found) { G.st8(found.complete ? 'hittegods_komplett' : 'hittegods'); setTimeout(() => play('hittat', 0.8), 1600); }
  gcCheck();
  vanner.rapportera({ dag: today(), stjarnor: n.stars, tips: n.n, ledtradar: n.mistakes, streak: streakNow(), rang: S.night });
  if (n.n === LAST_NIGHT) { G.show('choice'); return; }
  G.show('dawn', { n: n.n, stars: n.stars, results: n.results, pay: n.pay, bonus, found: found?.k });
  if (found?.complete) G.show('lostitem', { k: found.k, complete: true });
  // Sjöflygeln öppnar efter natt 7 (första gången), och erbjudandet kommer efter den fria natten
  if (n.n === FREE_NIGHTS && fr.first && !S.seen.lakeOpenShown) { S.seen.lakeOpenShown = 1; persist(); G.show('lakeopen', {}); }
  if (n.n === LAKE_FREE && fr.first && !owns('lakewing')) G.show('shop', { mark: 'lakewing', pitch: L(['The ice is cracking. Six more Lake Wing nights and the end of the story are in the Lake Wing.', 'Isen spricker. Sex nätter till och slutet på historien finns i Sjöflygeln.']) });
  if (n.n === LAKE_LAST && fr.first) G.show('reward', { icon: 'key', title: L(['The Lake Wing is quiet', 'Sjöflygeln är tyst']), body: L(['You survived the ice. The key that was never made is yours.', 'Du klarade isen. Nyckeln som aldrig tillverkades är din.']) });
  if (n.n === 1 && fr.first && canAsk()) G.show('notis');
  if (n.n === FREE_NIGHTS && !owns('guestbook')) G.show('shop', { mark: 'guestbook', pitch: L(['Edwin is still in the motel. Nights 8–20 and all five endings are in the full guestbook.', 'Edwin är kvar i motellet. Nätterna 8–20 och alla fem slut finns i hela gästboken.']) });
  // betygsfrågan: bara efter en felfri natt eller en ny regel klarad, aldrig för en ny spelare
  if (n.stars === 3 && fr.first && n.n >= 3) happyMoment('felfri', S.days.length);
};
G.onDark = (n) => {
  if (n.daily) { G.onDaily(n.guests[0], false, false); return; }
  const fails = failNight();
  G.st8('morker');
  G.show('dark', { n: n.n, clock: nightClock() });
  if (fails >= 2 && !owns('toolbox')) G.show('shop', { mark: 'toolbox', pitch: L(['Two dark nights in a row. The porter\'s toolbox has a UV lamp that shows what is wrong.', 'Två mörka nätter i rad. Portierns verktygslåda har en UV-lampa som visar vad som är fel.']) });
};
G.onDaily = (g, give, ok) => {
  if (S.daily[today()]) return;
  S.daily[today()] = { ok, give }; persist();
  missionEvent('daily');
  const st = bumpStreak();
  G.st8('dagens_gast');
  G.show('daily', { g, give, ok });
  if (st.milestone) { play('streak'); G.show('reward', { icon: 'flame', title: L(['{0} days in a row!', '{0} dagar i rad!'], st.milestone), body: L(['The bell rings for you every night now. Keep coming back.', 'Klockan ringer för dig varje natt nu. Fortsätt komma tillbaka.']) }); if (ok) happyMoment('svit', S.days.length); }
};
G.onEnding = (d) => { if (d.first) happyMoment('slut', S.days.length); };
G.onScreen = (s) => { if (s === 'home') { music('meny'); ambience('amb_natt'); } };

// ---------- start ----------
let ready = false;
resize(); initInput(cv);
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
const firstTouch = () => { unlock(); if (G.screen !== 'night') music('meny'); else if (N) ambience('amb_natt'); window.removeEventListener('pointerdown', firstTouch); };
window.addEventListener('pointerdown', firstTouch);

function boot() {
  ready = true;
  markDay();
  startShop((k) => { if (k) G.show('reward', { icon: 'check', title: productName(k), body: L(['Thank you! It is yours now.', 'Tack! Nu är den din.']) }); });
  startNotify(() => { if (G.screen !== 'night' && !talking()) G.go('home'); });
  ambience('amb_natt');
  // första starten går rakt in i första natten (ingen inloggning, inga frågor), med guiden
  if (isNew && !S.done[1]) { S.seen.wn = WHATS_NEW.v; persist(); startNight(1); }
  // nyheterna i versionen: en gång efter uppdateringen (inte för nya spelare)
  else if (S.seen.wn !== WHATS_NEW.v) { S.seen.wn = WHATS_NEW.v; persist(); G.st8(`nyheter_${WHATS_NEW.v.replace('.', '_')}`); G.show('whatsnew'); }
  gcStart();
  // djuplänkar: hollowmere://v/<kod> lägger till en vän, hollowmere://sjoflygeln (App Store-händelsen) visar Sjöflygeln
  try {
    const App = window.Capacitor?.Plugins?.App;
    App?.addListener?.('appUrlOpen', async (e) => { if (/sjoflygeln/.test(e?.url || '')) { G.st8('event_lank'); if (G.screen !== 'night') { G.go('home'); G.show(eventOn() ? 'event' : 'lakeopen', { locked: !lakeOpen() }); } return; } const k = vanner.kodUrLank?.(e?.url || ''); if (!k) return; const res = await vanner.laggTill(k); if (res?.ok) { say1(L(['Friend added!', 'Vän tillagd!'])); G.show('friends'); } });
  } catch { /* ok */ }
}
boot();

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; G.t += dt;
  ctx.imageSmoothingEnabled = false;
  begin();
  if (!ready) {
    rect(ctx, 0, 0, V.W, V.H, PAL.ink);
    text(ctx, 'HOLLOWMERE', V.W / 2, V.H / 2 - 20, { align: 'c', color: PAL.pale, scale: 2 });
  } else {
    if (G.screen === 'night') { update(dt); drawNight(ctx); } else if (G.screen === 'book') drawBook(ctx); else drawHome(ctx);
    if (G.modal && !talking()) drawModal(ctx);
    drawTalk(ctx);
    drawToast(ctx);
    crt(ctx, G.t, 1);
  }
  end();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// för proven (tools/*.mjs)
window.__hm = { G, S, V, lay, prov: _prov, scrollTo, get N() { return N; }, persist, startNight, playNight, goHome, get ready() { return ready; } };
void glow; void SECRET_NIGHT; void LAKE_LAST; void lakeOpen;
