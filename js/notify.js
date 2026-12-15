// Notiserna (grundreglerna: lokala påminnelser + push från vår egen server combhollow.8bitcat.io).
// - Lokalt, schemalagt när appen går i bakgrunden:
//   «Bina är hemma med full last» när förrådet blir fullt, «Dagens blomma» nästa morgon kl. 9 (dubbel nektar),
//   en räddning för sviten på kvällen, och en sista efter 3 och 7 dagar. Högst 2 per dag, aldrig 21–08,
//   och ingenting efter 14 dagar utan appen.
// - Frågan ställs när guiden är klar: först spelets egen ruta (screens.js «notis»), sedan Apples.
// - Pushkoden går till servern via vanner.reg({ token }) – servern skickar «X skickade dig ett svärmbi».
import { L, LANG } from './i18n.js';
import { S, streakNow, today, addDays, fullIn, dailyFlower, nick, level } from './state.js';
import { PATCHES, LEVELS } from './data.js';
import { vanner } from './vanner.js';

const KEY = 'combhollow.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const DAY = 864e5;
const IDS = { full: 401, flower: 402, streak: 403, back3: 404, back7: 405 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function read() { try { return { asked: false, token: '', hour: 18, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '', hour: 18 }; } }
const N = read();
const persistN = () => { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ok */ } };

export const BACK = [
  ['The bees are buzzing at the entrance. They miss their queen.', 'Bina surrar vid ingången. De saknar sin drottning.'],
  ['The meadow is in bloom. Your workers are waiting for orders.', 'Ängen blommar. Dina arbetsbin väntar på order.'],
  ['Winter is coming to the apple tree. Is there honey enough?', 'Vintern närmar sig äppelträdet. Räcker honungen?'],
];
function allowed(ms) { const d = new Date(ms); if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0); return d.getTime(); }
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body }]
export function plan(now = Date.now()) {
  const out = [], sn = streakNow(), h = Math.min(20, Math.max(9, N.hour | 0)), played = S.days.includes(today());
  const f = fullIn();
  if (f != null && f > 10 * 60e3) out.push({ id: IDS.full, prio: 0, t: now + f, body: L(['The bees are home with full loads. The honey store is almost full!', 'Bina är hemma med full last. Honungsförrådet är nästan fullt!']) });
  const fl = PATCHES[dailyFlower(addDays(today(), 1))];
  if (fl) out.push({ id: IDS.flower, prio: 1, t: at(1, 9, 0), body: L(['The {0} is blooming today – double nectar for your bees.', '{0} blommar i dag – dubbel nektar åt dina bin.'], L(fl.name)) });
  if (sn >= 2) out.push({ id: IDS.streak, prio: 0, t: at(played ? 1 : 0, 20, 15), body: L(['Your {0}-day streak ends tonight. A quick visit to the hive is enough.', 'Din svit på {0} dagar går ut i kväll. Ett kort besök i kupan räcker.'], sn) });
  const day = Math.floor(now / DAY);
  out.push({ id: IDS.back3, prio: 2, t: at(3, h, 5), body: L(BACK[day % BACK.length]) });
  out.push({ id: IDS.back7, prio: 2, t: at(7, h, 5), body: L(['Your hive ({0}) has kept collecting. Come and see how much honey there is!', 'Din kupa ({0}) har samlat hela tiden. Kom och se hur mycket honung det blev!'], L(LEVELS[level()].name)) });
  for (const n of out) { n.t = allowed(n.t); n.title = 'Combhollow Hive'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), k = perDay.get(d) || 0; if (k < 2) { perDay.set(d, k + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function clearLocal() { const ln = LN(); if (!ln?.cancel) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }
async function schedule() {
  const ln = LN(); if (!ln?.schedule || N.on === false || !(await granted())) return;
  try {
    await clearLocal();
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { djup: 'kupa' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
// servern får veta att vi finns (och pushkoden om lov getts); anropas vid start och när appen kommer fram
export function tellServer() {
  try { vanner.reg({ namn: nick(), sprak: LANG, rang: S.year * 100 + level(), streak: streakNow(), ...(N.token ? { token: N.on === false ? null : N.token } : {}) }); } catch { /* inget nät */ }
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
  if (ln?.addListener) ln.addListener('localNotificationActionPerformed', () => { st8('notis_oppnad'); onOpen?.('kupa'); });
  if (pn?.addListener) {
    pn.addListener('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); } });
    pn.addListener('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); onOpen?.(a?.notification?.data?.djup || 'kupa'); });
    if (N.asked && N.on !== false) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else { clearLocal(); tellServer(); } });
  clearLocal(); tellServer();
}
export const _notis = { N, plan };
