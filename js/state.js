// Combhollow Hive – sparläget (combhollow.save), köpen (combhollow.kop, för sig så att inget i spelet kan ta bort ett köp)
// och simuleringen: flygturer, barnkammare, vaxverkstad, kalendern, tiden borta och vintern.
import { CELLS, CENTER, GRID_W, GRID_H, REACH, buildCost, upgradeCost, BROOD_COST, WAX_COST, BUILD_TIME, ZONES, PATCHES, DAYS_PER, DAY_S, YEAR_DAYS, daysFor, winterGoal, LEVELS, ABILITIES, PRODUCTS, GIFTS, NICK_A, NICK_B , EVENTS } from './data.js';

const KEY = 'combhollow.save', KOP_KEY = 'combhollow.kop';
const key = (q, r) => `${q},${r}`;
function startCells() {
  const c = {}, { q, r } = CENTER;
  c[key(q, r)] = { k: 'DR', lvl: 1, b: BUILD_TIME };
  // tre grannar (drottningen står i en jämn kolumn): honung ovanför, pollen till vänster, barnkammare till höger
  for (const [qq, rr, k] of [[q, r - 1, 'HO'], [q - 1, r, 'PO'], [q + 1, r, 'BA']]) c[key(qq, rr)] = { k, lvl: 1, b: BUILD_TIME };
  return c;
}
const fresh = () => ({
  v: 1, t0: Date.now(), last: Date.now(), year: 1, yt: 0, wins: 0, misses: 0,
  res: { honey: 60, pollen: 20, wax: 40 }, bees: 6,
  cells: startCells(), built: 3, assign: {}, trips: {}, broodT: 0, waxT: 0, waxOn: true,
  abil: {}, abilChoice: null, total: { honey: 0, bees: 0 },
  streak: { n: 0, last: '', best: 0, freeze: '' }, gift: { i: 0, last: '' }, days: [], sessions: 0, nick: '', seen: {}, happy: 0,
  starterUntil: 0, swarm: { sent: {} }, guide: 0,
});
function read() {
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!j) return fresh(); const f = fresh(); return { ...f, ...j, res: { ...f.res, ...j.res }, streak: { ...f.streak, ...j.streak }, gift: { ...f.gift, ...j.gift }, swarm: { ...f.swarm, ...j.swarm } }; } catch { return fresh(); }
}
export const S = read();
export const isNew = !localStorage.getItem(KEY);
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ingen lagring */ } }
export function resetAll() { try { localStorage.removeItem(KEY); } catch { /* ok */ } location.reload(); }

// ---------- datum, svit ----------
const pad = (n) => String(n).padStart(2, '0');
export const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let fake = null;
try { const q = new URLSearchParams(location.search).get('dag'); if (/^\d{4}-\d\d-\d\d$/.test(q || '')) fake = q; } catch { /* ok */ }
export const today = () => fake || dateStr();
export const addDays = (date, n) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return dateStr(d); };
export function weekOf(date) { const d = new Date(date + 'T12:00:00'); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3); const w1 = new Date(d.getFullYear(), 0, 4); return `${d.getFullYear()}-W${pad(1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7))}`; }
export function markDay() { const t = today(); if (!S.days.includes(t)) { S.days.push(t); if (S.days.length > 400) S.days.shift(); } S.sessions++; persist(); }
export function streakNow() {
  const t = today(), s = S.streak;
  if (!s.last) return 0;
  if (s.last === t || s.last === addDays(t, -1)) return s.n;
  if (s.last === addDays(t, -2) && s.freeze !== weekOf(t)) return s.n;   // ett frysskydd i veckan räddar en missad dag
  return 0;
}
export function bumpStreak() {
  const t = today(), s = S.streak;
  if (s.last === t) return { n: s.n };
  let froze = false;
  if (s.last === addDays(t, -1)) s.n++;
  else if (s.last === addDays(t, -2) && s.freeze !== weekOf(t)) { s.n++; s.freeze = weekOf(t); froze = true; } else s.n = 1;
  s.last = t; s.best = Math.max(s.best, s.n); persist();
  return { n: s.n, froze, milestone: [3, 7, 14, 30, 50, 100].includes(s.n) ? s.n : 0 };
}
// ---------- dagens gåva: sju kort, missad dag tar inte bort något, sviten ger +10 % per dag (högst +100 %) ----------
export const giftReady = () => S.gift.last !== today();
export function takeGift() {
  if (!giftReady()) return null;
  const st = bumpStreak(), g = GIFTS[S.gift.i % 7], bonus = Math.min(100, Math.max(0, (st.n - 1) * 10)), m = 1 + bonus / 100;
  const got = {};
  for (const k of ['honey', 'pollen', 'wax']) if (g[k]) { got[k] = Math.round(g[k] * m); S.res[k] += got[k]; }
  if (g.bees) { got.bees = g.bees; S.bees += g.bees; }
  S.gift.i++; S.gift.last = today(); persist();
  return { got, bonus, streak: st };
}

// ---------- smeknamn ----------
export function nick() { if (!S.nick) rollNick(); return S.nick; }
export function rollNick() { S.nick = NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + NICK_B[Math.floor(Math.random() * NICK_B.length)]; persist(); return S.nick; }

// ---------- köpen ----------
function readKop() { try { const k = JSON.parse(localStorage.getItem(KOP_KEY) || '{}'); return { own: k.own || {}, tx: k.tx || [], n: k.n || {} }; } catch { return { own: {}, tx: [], n: {} }; } }
export const kop = readKop();
export function persistKop() { try { localStorage.setItem(KOP_KEY, JSON.stringify(kop)); } catch { /* ok */ } }
let unlockAll = false;
try { unlockAll = !window.Capacitor?.isNativePlatform?.() && new URLSearchParams(location.search).has('allt'); } catch { /* ok */ }
export const owns = (k) => unlockAll || !!kop.own[k];
export function grantProduct(k) {
  const p = PRODUCTS[k];
  if (!p) return false;
  if (p.once) {
    if (kop.own[k]) return false;
    kop.own[k] = true; persistKop();
    if (k === 'starter') { S.bees += 5; S.res.honey += 300; placeFree('VA'); }
    if (k === 'tree') S.bees += 20;
  } else {
    kop.n[k] = (kop.n[k] || 0) + 1; persistKop();
    if (k === 'nectar') S.res.honey = Math.max(S.res.honey, caps().honey);
    if (k === 'bloom') S.bloomUntil = Math.max(Date.now(), S.bloomUntil || 0) + 2 * 3600e3;   // p5: köper man igen förlängs det
  }
  if (p.skin) S.skin = p.skin;   // p6: det nya vaxet väljs direkt
  persist();
  return true;
}
// p5: Blomsterregn – simTid är den simulerade tiden när tiden borta räknas in, så att regnet bara gäller så länge det varade
let simTid = null;
const nuTid = () => simTid ?? Date.now();
export const bloomLeft = () => Math.max(0, ((S.bloomUntil || 0) - Date.now()) / 1000);
// p6: vaxets färg – bara en färg man äger; Hela trädet ger guld som standard
export function skinOwned(s) { return s === '' || (s === 'gold' ? owns('tree') : Object.keys(PRODUCTS).some((k) => PRODUCTS[k].skin === s && owns(k))); }
export const combSkin = () => (S.skin != null && skinOwned(S.skin) ? S.skin : owns('tree') ? 'gold' : '');
export function revokeProduct(k) { if (kop.own[k]) { delete kop.own[k]; persistKop(); } }
// startsvärmen: en gång efter första klarade vintern, från tredje sessionen, i 72 timmar
export const starterOn = () => !owns('starter') && S.starterUntil > Date.now();
export function maybeStarter() { if (!owns('starter') && !S.starterUntil && S.wins >= 1 && S.sessions >= 3) { S.starterUntil = Date.now() + 72 * 3600e3; persist(); return true; } return false; }

// ---------- hexrutnätet ----------
// platta hexagoner i kolumner; udda kolumner en halv cell ned. Grannar och avstånd via kubkoordinater.
export function nb(q, r) {
  const odd = q & 1, d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
  return d.map(([dq, dr]) => ({ q: q + dq, r: r + dr })).filter((p) => p.q >= 0 && p.r >= 0 && p.q < GRID_W && p.r < GRID_H);
}
const cube = (q, r) => { const x = q, z = r - (q - (q & 1)) / 2; return { x, z, y: -x - z }; };
export const dist = (a, b) => { const A = cube(a.q, a.r), B = cube(b.q, b.r); return Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y), Math.abs(A.z - B.z)); };
export const cellAt = (q, r) => S.cells[key(q, r)] || null;
export const reach = () => REACH[Math.min(REACH.length - 1, S.year - 1)];
// tomma platser man kan bygga på: granne till en färdig cell och inom räckvidden
export function slots() {
  const out = [], seen = new Set(), R = reach();
  for (const k in S.cells) {
    const [q, r] = k.split(',').map(Number);
    for (const p of nb(q, r)) { const kk = key(p.q, p.r); if (S.cells[kk] || seen.has(kk) || dist(p, CENTER) > R) continue; seen.add(kk); out.push(p); }
  }
  return out;
}
export const cellCount = () => Object.keys(S.cells).length - 1;
export const nextCost = () => buildCost(S.built + 1);
export const typeOpen = (k) => { const c = CELLS[k]; if (!c || c.fixed) return false; if (c.zone != null) return zoneOpen(ZONES[c.zone].id); return !c.from || S.year >= c.from || owns('tree'); };
export const typeCount = (k, lvlw = true) => Object.values(S.cells).reduce((a, c) => a + (c.k === k && c.b >= BUILD_TIME ? (lvlw ? lvlMul(c.lvl) : 1) : 0), 0);
export const lvlMul = (l) => (l >= 3 ? 2.5 : l === 2 ? 1.75 : 1);
export function build(q, r, k) {
  if (S.cells[key(q, r)] || !typeOpen(k)) return false;
  if (!slots().some((p) => p.q === q && p.r === r)) return false;
  const cost = nextCost();
  if (S.res.wax < cost) return false;
  S.res.wax -= cost; S.built++;
  S.cells[key(q, r)] = { k, lvl: 1, b: 0 };
  questAdd('build', 1);
  persist();
  return true;
}
function placeFree(k) { const s = slots().sort((a, b) => dist(a, CENTER) - dist(b, CENTER))[0]; if (s) { S.cells[key(s.q, s.r)] = { k, lvl: 1, b: 0 }; S.built++; } }
export const upCost = (c) => upgradeCost(c.lvl, S.built);
export function upgrade(q, r) {
  const c = cellAt(q, r); if (!c || c.lvl >= 3 || c.b < BUILD_TIME) return false;
  const cost = upCost(c); if (S.res.wax < cost) return false;
  S.res.wax -= cost; c.lvl++; questAdd('upgrade', 1); persist(); return true;
}
export function demolish(q, r) {
  const c = cellAt(q, r); if (!c || CELLS[c.k].fixed) return false;
  // inte om en annan cell bara hänger ihop via den här
  delete S.cells[key(q, r)];
  if (!connected()) { S.cells[key(q, r)] = c; return false; }
  S.res.wax += Math.floor(buildCost(S.built) / 3); persist(); return true;
}
function connected() {
  const all = Object.keys(S.cells), seen = new Set([key(CENTER.q, CENTER.r)]), st = [CENTER];
  while (st.length) { const p = st.pop(); for (const n of nb(p.q, p.r)) { const kk = key(n.q, n.r); if (S.cells[kk] && !seen.has(kk)) { seen.add(kk); st.push(n); } } }
  return seen.size === all.length;
}
// kupans nivå räknar bara färdiga celler, så att rutan för ny nivå kommer när cellen är klar (rapporten 18 dec, a3)
export function level() { let i = 0; const n = Object.values(S.cells).filter((c) => c.b >= BUILD_TIME).length - 1; LEVELS.forEach((l, j) => { if (n >= l.cells) i = j; }); return i; }

// ---------- förråd och takt ----------
const ab = (k) => S.abil[k] | 0;
export function caps() {
  const c = { honey: 0, pollen: 0, wax: 0, bees: 0 };
  for (const cell of Object.values(S.cells)) { if (cell.b < BUILD_TIME) continue; const d = CELLS[cell.k].cap; if (!d) continue; const m = lvlMul(cell.lvl); for (const k in d) c[k] += d[k] * m; }
  const sm = (1 + 0.15 * ab('store')) * (owns('bigstore') ? 2 : 1);
  c.honey = Math.round(c.honey * sm); c.pollen = Math.round(c.pollen * sm); c.wax = Math.round((c.wax + 30) * sm);
  c.bees = Math.round(c.bees + 4 * ab('swarm') + (owns('starter') ? 5 : 0) + (owns('tree') ? 20 : 0));
  return c;
}
// s6: evenemang i spelet (In-App Event i App Store): under veckan är ängen öppen för alla, blommar och ger dubbel nektar.
// ?event=<id> provkör ett evenemang i webbläsaren (inte i appen).
let eventProv = null;
try { eventProv = !window.Capacitor?.isNativePlatform?.() && new URLSearchParams(location.search).get('event'); } catch { /* ok */ }
export const eventNow = (d = today()) => EVENTS.find((e) => e.id === eventProv || (d >= e.from && d <= e.to)) || null;
export const zoneOpen = (id) => { const z = ZONES.find((x) => x.id === id); return !!z && (S.year >= z.year || owns('tree') || (z.key && owns(z.key)) || eventNow()?.zone === id); };
export const daysPer = () => daysFor(S.year);
export const yearLen = () => daysPer() * 3 * DAY_S;
export const season = () => Math.max(0, Math.min(2, Math.floor(S.yt / (daysPer() * DAY_S))));
export const dayOfSeason = () => Math.min(daysPer(), Math.floor((S.yt % (daysPer() * DAY_S)) / DAY_S) + 1);
export const yearEnd = () => S.yt >= yearLen() - 0.01;
export const blooming = (p) => PATCHES[p].bloom.includes(season()) || eventNow()?.patch === p;
// dagens blomma: samma för alla, byts varje kalenderdag, ger dubbel nektar
export function dailyFlower(date = today()) {
  const list = ZONES.filter((z) => zoneOpen(z.id)).flatMap((z) => z.patches.map((p) => p.id));
  let h = 7; for (const ch of date) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
export const tripTime = (id) => PATCHES[id].t / (1 + 0.12 * ab('wings')) / (1 + 0.08 * typeCount('KG'));
export function load(id) {
  const p = PATCHES[id], dbl = (id === dailyFlower() ? 2 : 1) * (eventNow()?.patch === id ? 2 : 1) * (nuTid() < (S.bloomUntil || 0) ? 2 : 1);
  return { n: p.n * (1 + 0.15 * ab('baskets')) * (owns('tree') ? 2 : 1) * dbl * (1 + 0.03 * albumCount()), p: p.p * (1 + 0.3 * ab('pollen')) };
}
export const out = () => Object.values(S.assign).reduce((a, b) => a + (b | 0), 0);
export const home = () => Math.max(0, S.bees - out());
export function assign(id, d) {
  const p = PATCHES[id]; if (!p || !zoneOpen(p.zone) || !blooming(id)) return 0;
  const cur = S.assign[id] | 0, n = Math.max(0, Math.min(p.slots, cur + d, cur + home()));
  if (n === cur) return 0;
  if (cur === 0 && n > 0) S.trips[id] = 0;
  if (n > cur) questAdd('send', n - cur);
  S.assign[id] = n; if (!n) { delete S.assign[id]; delete S.trips[id]; }
  persist(); return n - cur;
}
// «Skicka alla»: fyller de blommande ängarna, dagens blomma och mest nektar per sekund först
export function sendAll() {
  const list = Object.keys(PATCHES).filter((id) => zoneOpen(PATCHES[id].zone) && blooming(id)).sort((a, b) => { const la = load(a), lb = load(b); return lb.n / tripTime(b) - la.n / tripTime(a); });
  let n = 0; for (const id of list) { if (!home()) break; n += assign(id, home()); }
  return n;
}
// platser för bin på ängar som blommar just nu (Skicka gör något bara om det finns plats)
export const sendRoom = () => Object.keys(PATCHES).filter((id) => zoneOpen(PATCHES[id].zone) && blooming(id)).reduce((a, id) => a + Math.max(0, PATCHES[id].slots - (S.assign[id] | 0)), 0);
export const winterNeed = () => {
  const pr = Math.min(0.3, 0.06 * typeCount('PR'));
  return Math.round(winterGoal(S.year) * (1 - pr) * Math.pow(0.9, ab('warm')));
};
export const goalFrac = () => Math.min(1, S.res.honey / winterNeed());

// ---------- simuleringen ----------
// ev: tar emot händelser ({ t:'trip', id, honey, pollen }, { t:'bee' }, { t:'wax' }, { t:'built', k }, { t:'season', s }, { t:'full' }, { t:'wilt', id, n })
export function step(dt, ev = null, mul = 1) {
  if (!(dt > 0)) return;
  const C = caps();
  // kalendern stannar på höstens sista dag
  const s0 = season();
  S.yt = Math.min(yearLen() - 0.001, S.yt + dt);
  const s1 = season();
  // s6: när ett evenemang tar slut stängs dess äng igen, så samma flytt görs då också (inte bara vid årstidsbytet)
  const stangd = Object.keys(S.assign).filter((id) => !blooming(id) || !zoneOpen(PATCHES[id].zone));
  if (s1 !== s0 || stangd.length) {
    // blommor som slutat blomma: bina kommer hem
    // m3: bina flyger vidare själva till de ängar som blommar (bäst först), i stället för att bli hemma
    const ut = [];
    for (const id of stangd) { ut.push([id, S.assign[id] | 0]); delete S.assign[id]; delete S.trips[id]; }
    if (ut.length) {
      const n = ut.reduce((a, x) => a + x[1], 0), list = Object.keys(PATCHES).filter((id) => zoneOpen(PATCHES[id].zone) && blooming(id)).sort((a, b) => load(b).n / tripTime(b) - load(a).n / tripTime(a));
      let kvar = n, to = null;
      for (const id of list) { if (kvar <= 0) break; const m = assign(id, kvar); if (m > 0 && !to) to = id; kvar -= m; }
      ev?.({ t: 'wilt', id: ut[0][0], n, moved: n - kvar, to });
    }
    if (s1 !== s0) ev?.({ t: 'season', s: s1 });
  }
  // s2: sommarregnet håller bina hemma en stund, och efteråt ger nästa tur dubbel nektar
  let regn = false;
  if (S.rain > 0) { S.rain = Math.max(0, S.rain - dt); regn = true; if (!S.rain) S.afterRain = 1; }
  // flygturerna
  if (!regn) for (const id of Object.keys(S.assign)) {
    const a = S.assign[id] | 0; if (!a) continue;
    const T = tripTime(id);
    S.trips[id] = (S.trips[id] || 0) + dt;
    while (S.trips[id] >= T) {
      S.trips[id] -= T;
      const l = load(id), wasFull = S.res.honey >= C.honey;
      const ar = S.afterRain ? 2 : 1; if (S.afterRain) S.afterRain = 0;
      const h = Math.max(0, Math.min(a * l.n * mul * ar, C.honey - S.res.honey)), p = Math.max(0, Math.min(a * l.p * mul, C.pollen - S.res.pollen));
      S.res.honey += h; S.res.pollen += p; S.total.honey += h; questAdd('honey', h); questAdd('pollen', p); weekAdd(h);
      ev?.({ t: 'trip', id, honey: h, pollen: p, a });
      if (!wasFull && S.res.honey >= C.honey) ev?.({ t: 'full' });
    }
  }
  // barnkammaren
  const brood = typeCount('BA');
  if (brood > 0 && S.bees < C.bees) {
    S.broodT = Math.min(1, S.broodT + dt * brood * (1 + 0.25 * ab('brood')) / CELLS.BA.brood);
    if (S.broodT >= 1 && S.res.pollen >= BROOD_COST.pollen && S.res.honey >= BROOD_COST.honey) {
      S.broodT -= 1; S.res.pollen -= BROOD_COST.pollen; S.res.honey -= BROOD_COST.honey; S.bees++; S.total.bees++; questAdd('brood', 1); ev?.({ t: 'bee' });
    }
  }
  // vaxverkstäderna
  const vax = typeCount('VA');
  if (vax > 0 && S.waxOn && S.res.wax < C.wax) {
    S.waxT = Math.min(1, S.waxT + dt * vax * (1 + 0.25 * ab('wax')) / CELLS.VA.wax);
    if (S.waxT >= 1 && S.res.honey >= WAX_COST) { S.waxT -= 1; S.res.honey -= WAX_COST; S.res.wax += 1; ev?.({ t: 'wax' }); }
  }
  // celler som byggs ut
  for (const [ck, c] of Object.entries(S.cells)) if (c.b < BUILD_TIME) { c.b += dt; if (c.b >= BUILD_TIME) { c.b = BUILD_TIME; const [q, r] = ck.split(',').map(Number); ev?.({ t: 'built', k: c.k, q, r }); } }
  S.last = Date.now();
}
// tiden borta: högst 8 timmar (Stort honungsförråd: dubbelt så mycket samlat). → vad som hände
export function catchUp(now = Date.now()) {
  const away = Math.max(0, Math.min(8 * 3600, (now - (S.last || now)) / 1000));
  if (away < 30) { S.last = now; return null; }
  const before = { honey: S.res.honey, pollen: S.res.pollen, wax: S.res.wax, bees: S.bees }, s0 = season();
  let full = false;
  const mul = owns('bigstore') ? 2 : 1;
  const t0 = now - away * 1000;
  for (let t = 0; t < away; t += 2) { simTid = t0 + t * 1000; step(Math.min(2, away - t), (e) => { if (e.t === 'full') full = true; }, mul); }
  simTid = null;
  S.last = now; persist();
  return { away, honey: Math.round(S.res.honey - before.honey), pollen: Math.round(S.res.pollen - before.pollen), wax: Math.round(S.res.wax - before.wax), bees: S.bees - before.bees, full: full || S.res.honey >= caps().honey - 1, season: season() !== s0 };
}
// när nästa notis om fullt förråd borde komma (ms från nu), eller null
export function fullIn() {
  const C = caps(); let rate = 0;
  for (const id of Object.keys(S.assign)) rate += (S.assign[id] | 0) * load(id).n / tripTime(id);
  rate -= typeCount('VA') && S.waxOn ? typeCount('VA') * WAX_COST / CELLS.VA.wax : 0;
  if (rate <= 0.01 || S.res.honey >= C.honey * 0.9) return null;
  return ((C.honey * 0.95 - S.res.honey) / rate) * 1000;
}

// ---------- vintern ----------
export const canWinter = () => season() === 2 && (S.res.honey >= winterNeed() || yearEnd());
// → { ok, need, left, zone (ny zon), choice: [förmåga, förmåga] }
export function winter() {
  const need = winterNeed(), ok = S.res.honey >= need;
  const r = { ok, need, year: S.year };
  S.yh = 0;   // s7: årets honung börjar om (bästa året finns kvar i S.yhBest)
  if (ok) {
    S.res.honey -= need; S.wins++; S.year++;
    const z = ZONES.find((x) => x.year === S.year);
    if (z) r.zone = z.id;
    const keys = Object.keys(ABILITIES), a = keys[(S.year * 7 + S.wins * 3) % keys.length];
    let b = keys[(S.year * 5 + S.wins * 11 + 3) % keys.length]; if (b === a) b = keys[(keys.indexOf(a) + 1) % keys.length];
    S.abilChoice = [a, b]; r.choice = [a, b];
  } else {
    S.misses++; S.res.honey = 0; r.lost = S.bees - Math.max(4, Math.floor(S.bees * 0.7)); S.bees -= r.lost;
  }
  S.yt = 0; S.assign = {}; S.trips = {};
  persist();
  return r;
}
export function chooseAbility(k) { if (!S.abilChoice?.includes(k)) return false; S.abil[k] = (S.abil[k] | 0) + 1; S.abilChoice = null; persist(); return true; }

// kupan som kort text till servern (kompisarna ritar den): "q r typ nivå;…"
export const hiveCode = () => Object.entries(S.cells).filter(([, c]) => c.b >= BUILD_TIME).map(([k, c]) => `${k.replace(',', '')}${c.k}${c.lvl}`).join('');

// ---------- dagliga uppdrag (rapporten 18 dec, s1): tre små uppdrag om dagen och en kista när alla tre är hämtade ----------
export const QUESTS = {
  send: { goal: (y) => 20 + 10 * y, name: ['Send {0} bees to the meadow', 'Skicka {0} bin till ängen'], icon: 'meadow', rew: { wax: 1 } },
  build: { goal: () => 2, name: ['Build {0} cells', 'Bygg {0} celler'], icon: 'build', rew: { pollen: 1 } },
  honey: { goal: (y) => 150 + 150 * y, name: ['Collect {0} honey', 'Samla {0} honung'], icon: 'honey', rew: { wax: 1 } },
  pollen: { goal: (y) => 40 + 30 * y, name: ['Collect {0} pollen', 'Samla {0} pollen'], icon: 'pollen', rew: { honey: 1 } },
  brood: { goal: () => 3, name: ['Raise {0} new bees', 'Föd fram {0} nya bin'], icon: 'bee', rew: { wax: 1 } },
  upgrade: { goal: () => 1, name: ['Strengthen {0} cell', 'Förstärk {0} cell'], icon: 'up', rew: { pollen: 1 } },
};
const qReward = (k) => { const y = S.year, r = QUESTS[k].rew; return r.wax ? { wax: 20 + 12 * y } : r.pollen ? { pollen: 25 + 15 * y } : { honey: 80 + 60 * y }; };
export function quests() {
  const t = today();
  if (S.quests?.day !== t) {
    let h = 11; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = Object.keys(QUESTS).filter((k) => k !== 'upgrade' || S.built >= 6), pick = [];
    while (pick.length < 3 && pool.length) { const i = h % pool.length; pick.push(pool.splice(i, 1)[0]); h = (h * 1103515245 + 12345) >>> 0; }
    S.quests = { day: t, list: pick.map((k) => ({ k, goal: QUESTS[k].goal(S.year), n: 0, got: false, rew: qReward(k) })), chest: false };
  }
  return S.quests;
}
export function questAdd(kind, n) {
  if (!S.quests || S.quests.day !== today()) quests();
  if (!(n > 0)) return;
  for (const q of S.quests.list) if (q.k === kind && !q.got) q.n = Math.min(q.goal, q.n + n);
}
export const questReady = () => { const Q = quests(); return Q.list.some((q) => !q.got && q.n >= q.goal) || (!Q.chest && Q.list.every((q) => q.got)); };
export function questClaim(i) {
  const q = quests().list[i]; if (!q || q.got || q.n < q.goal) return null;
  q.got = true; const C = caps();
  for (const [k, v] of Object.entries(q.rew)) S.res[k] = Math.min(C[k] ?? 1e9, S.res[k] + v);
  persist(); return q.rew;
}
export function chestClaim() {
  const Q = quests(); if (Q.chest || !Q.list.every((q) => q.got)) return null;
  Q.chest = true; const C = caps(), wax = 30 + 15 * S.year;
  S.bees += 1; S.res.wax = Math.min(C.wax, S.res.wax + wax);
  persist(); return { bees: 1, wax };
}

// ---------- bisorter att samla (rapporten 18 dec, s3): varje vild sort ger +3 % nektar för alltid ----------
export const WILD = {
  humla: { name: ['Bumblebee', 'Humla'], what: ['Big and fuzzy, flies even when it is cold.', 'Stor och luden, flyger även när det är kallt.'], s: [0, 1, 2] },
  murarbi: { name: ['Mason bee', 'Murarbi'], what: ['Builds its nest with mud in old walls.', 'Bygger sitt bo med lera i gamla murar.'], s: [0] },
  snickarbi: { name: ['Carpenter bee', 'Snickarbi'], what: ['Shiny black, gnaws its nest in dead wood.', 'Glänsande svart, gnager sitt bo i död ved.'], s: [1] },
  sandbi: { name: ['Mining bee', 'Sandbi'], what: ['Digs tiny tunnels in sandy ground.', 'Gräver små gångar i sandig mark.'], s: [0, 1] },
};
export const albumCount = () => Object.keys(S.album || {}).length;
export function befriend(k) { if (!WILD[k] || S.album?.[k]) return false; S.album = { ...(S.album || {}), [k]: today() }; persist(); return true; }

// ---------- kupans utseende (rapporten 18 dec, s5): dekor runt kakan som låses upp med åren och kan slås av ----------
export const DECOR = {
  moss: { year: 2, name: ['Moss', 'Mossa'], what: ['Soft moss around the hollow.', 'Mjuk mossa runt hålet.'] },
  fungi: { year: 3, name: ['Tree fungi', 'Tickor'], what: ['Shelf fungi and toadstools.', 'Tickor och flugsvampar.'] },
  pots: { year: 4, name: ['Flower pots', 'Blomkrukor'], what: ['Flowers on a little shelf.', 'Blommor på en liten hylla.'] },
  lanterns: { year: 5, name: ['Lanterns', 'Lyktor'], what: ['Two warm, glowing lanterns.', 'Två varma, lysande lyktor.'] },
};
export const decorOpen = (k) => S.year >= DECOR[k].year;
export const decorOn = (k) => decorOpen(k) && !S.decorOff?.[k];
export function decorToggle(k) { if (!decorOpen(k)) return; S.decorOff = { ...(S.decorOff || {}), [k]: !S.decorOff?.[k] }; persist(); }

// ---------- veckans honungstävling (rapporten 18 dec, s4): honung insamlad den här ISO-veckan ----------
export function weekHoney() { const k = weekOf(today()); if (S.week?.k !== k) S.week = { k, h: 0 }; return S.week; }
export function weekAdd(h) { if (h > 0) { weekHoney().h += h; S.yh = (S.yh || 0) + h; S.yhBest = Math.max(S.yhBest || 0, S.yh); } }   // s7: årets honung (Game Center)
