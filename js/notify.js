// Notiserna (grundreglerna: lokala påminnelser + push från vår egen server combhollow.8bitcat.io).
// - Lokalt, schemalagt när appen går i bakgrunden: «klockan i receptionen ringer» nästa dag vid den tid man brukar spela
//   (texterna roterar), en räddning för sviten på kvällen, och en sista efter 3 och 7 dagar. Högst 2 per dag,
//   aldrig 21–08, och ingenting efter 14 dagar utan appen.
// - Frågan ställs efter första klarade natten: först spelets egen ruta (screens.js «notis»), sedan Apples.
// - Pushkoden går till servern via vanner.reg({ token }) – servern skickar «din vän klarade natt 9».
import { L, LANG } from './i18n.js';
import { S, streakNow, today, lakeOpen } from './state.js';
import { vanner } from './vanner.js';
import { nick } from './state.js';

const KEY = 'combhollow.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const DAY = 864e5;
const IDS = { knock: 401, streak: 402, back3: 403, back7: 404 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function read() { try { return { asked: false, token: '', hour: 18, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', hour: 18 }; } }
const N = read();
const persistN = () => { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ok */ } };

export const KNOCKS = [
  ['The bell at the desk is ringing. Someone is waiting.', 'Klockan i receptionen ringer. Någon står och väntar.'],
  ['The fog is in. Tonight\'s guests are on their way.', 'Dimman har kommit. Nattens gäster är på väg.'],
  ['Room 6 called again. Nobody answered.', 'Rum 6 ringde igen. Ingen svarade.'],
  ['A new rule has been added to the sheet.', 'En ny regel har lagts till på bladet.'],
  ['Today\'s guest is waiting at Combhollow Hive. Will you let them in?', 'Dagens gäst väntar på Combhollow Hive. Släpper du in hen?'],
  ['Someone is standing in the rain outside reception.', 'Någon står i regnet utanför receptionen.'],
  ['The night porter is needed. The lamp is charged.', 'Nattportiern behövs. Lampan är laddad.'],
  ['Wet footprints lead up to the desk.', 'Våta fotspår leder fram till disken.'],
  ['The keys are rattling on the board. Your shift is starting.', 'Nycklarna skramlar på tavlan. Ditt skift börjar.'],
  ['Mrs Vale left a note: «Don\'t be late tonight.»', 'Fru Vale lämnade en lapp: «Kom inte för sent i kväll.»'],
  ['The lake is very calm tonight. Too calm.', 'Sjön är väldigt lugn i kväll. För lugn.'],
  ['Something is knocking in the hallway. Come back and check.', 'Något knackar i korridoren. Kom tillbaka och kolla.'],
];
function allowed(ms) { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0); return d.getTime(); }
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(now = Date.now()) {
  const out = [], solved = !!S.daily[today()], sn = streakNow(), h = Math.min(20, Math.max(9, N.hour | 0));
  const dayNo = Math.floor(now / DAY);
  if (sn >= 2) out.push({ id: IDS.streak, prio: 0, t: at(solved ? 1 : 0, 20, 15), body: L(['Your {0}-day streak ends tonight. Today\'s guest is enough.', 'Din svit på {0} dagar går ut i kväll. Dagens gäst räcker.'], sn) });
  out.push({ id: IDS.knock, prio: 1, t: at(1, h, 5), body: L(KNOCKS[(dayNo + 1) % KNOCKS.length]) });
  out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: L(KNOCKS[(dayNo + 3) % KNOCKS.length]) });
  out.push({ id: IDS.back7, prio: 2, t: at(7, h, 5), body: lakeOpen() && !S.done[29] ? L(['The Lake Wing is open! New guests are waiting on the ice.', 'Sjöflygeln har öppnat! Nya gäster väntar på isen.']) : L(['Combhollow Hive has kept your lamp charged. The guests keep coming.', 'Combhollow Hive har hållit din lampa laddad. Gästerna fortsätter komma.']) });
  for (const n of out) { n.t = allowed(n.t); n.title = 'Combhollow Hive Motel'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), k = perDay.get(d) || 0; if (k < 1) { perDay.set(d, k + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function clearLocal() { const ln = LN(); if (!ln?.cancel) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }
async function schedule() {
  const ln = LN(); if (!ln?.schedule || N.on === false || !(await granted())) return;
  try {
    await clearLocal();
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { djup: 'dagens' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
// servern får veta att vi finns (och pushkoden om lov getts); anropas vid start och när appen kommer fram
export function tellServer() {
  try { vanner.reg({ namn: nick(), sprak: LANG, rang: S.night, streak: streakNow(), ...(N.token ? { token: N.on === false ? null : N.token } : {}) }); } catch { /* inget nät */ }
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try { const p = await pn.checkPermissions(); if (p?.receive === 'prompt') await pn.requestPermissions(); if ((await pn.checkPermissions())?.receive === 'granted') await pn.register(); } catch { /* ok */ }
}
// Apples ruta, en gång (efter spelets egen ruta)
export async function askOnce() {
  const ln = LN(); if (N.asked) return;
  N.asked = true; persistN();
  if (!ln) return;
  try { if ((await ln.checkPermissions())?.display === 'prompt') { const r = await ln.requestPermissions(); st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej'); } } catch { /* ok */ }
  registerPush();
}
export const canAsk = () => !N.asked && !!LN();
export function declineAsk() { N.asked = true; N.on = false; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
export function startNotify(onOpen) {
  const ln = LN(), pn = PN();
  N.hour = new Date().getHours(); persistN();
  if (ln?.addListener) ln.addListener('localNotificationActionPerformed', () => { st8('notis_oppnad'); onOpen?.('dagens'); });
  if (pn?.addListener) {
    pn.addListener('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.data?.djup || 'dagens'); });
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); tellServer(); } });
  clearLocal(); tellServer();
}
export const _notis = { N, plan };
