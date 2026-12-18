// Combhollow Hive – skärmarna: kupan (start), ängen och alla rutor. Allt ritas om varje bildruta; knappar anmäler sig
// med hit()/button() (ui.js). Guiden pekar på de riktiga knapparna (G.guide 1–6).
import { V, PAL, rect, panel, icon, icon8, blit, shadow } from './gfx.js';
import { text, para, wrap, textW, LINE, fit } from './font.js';
import { hit, button, iconButton, modal, scroll, endScroll, scrollTo, dot, plate, guard } from './ui.js';
import { G, say1, queenSays, talking } from './app.js';
import { L, LANG, LANGS, langName, setLang } from './i18n.js';
import { CELLS, BUILD_ORDER, ZONES, PATCHES, SEASONS, DAYS_PER, DAY_S, YEAR_DAYS, LEVELS, ABILITIES, PRODUCTS, ORDER, SKINS, GIFTS, MORE, CENTER, BUILD_TIME } from './data.js';
import { S, persist, caps, season, dayOfSeason, yearEnd, slots, cellAt, build, upgrade, upCost, demolish, nextCost, typeOpen, typeCount, level, cellCount, zoneOpen, blooming, dailyFlower, tripTime, load, out, home, assign, sendAll, winterNeed, goalFrac, canWinter, winter, chooseAbility, sendRoom, yearLen, quests, questReady, questClaim, chestClaim, QUESTS, WILD, albumCount, befriend, weekHoney, eventNow, bloomLeft, combSkin, skinOwned, DECOR, decorOpen, decorOn, decorToggle, owns, starterOn, giftReady, takeGift, streakNow, nick, rollNick, dist, hiveCode } from './state.js';
import { HEX, COMB_W, COMB_H, cellXY, combCanvas, cellIcon, slotSprite, selSprite, drawBee, treeCanvas, patchCanvas, drawFlowers, flowerSprite, flowerSpots, snow, leaves, decorSprite } from './art.js';
import { play, music, ambience, musicOn, soundOn, envOn, setMusic, setSfx, setEnv } from './sound.js';
import { buy, restore, priceText } from './shop.js';
import { askOnce, declineAsk, notisOn, setNotis } from './notify.js';
import { vanner } from './vanner.js';
import { happyMoment } from './rate.js';
import { APP_STORE_ID, VERSION, WEB } from './config.js';
import { gcFinns, gcVisa } from './gamecenter.js';

const fmt = (n) => { n = Math.floor(n); return n >= 100000 ? Math.round(n / 1000) + 'k' : n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n); };
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const openUrl = (u) => { try { const B = window.Capacitor?.Plugins?.Browser; if (B?.open) { B.open({ url: u }); return; } } catch { /* ok */ } window.open(u, '_blank'); };
export const productName = (k) => L(PRODUCTS[k].name);
const rangText = (v) => { const n = +v | 0; if (n < 100) return ''; const lv = LEVELS[Math.min(LEVELS.length - 1, n % 100)]; return L(['Year {0}', 'År {0}'], Math.floor(n / 100)) + (lv ? ' – ' + L(lv.name) : ''); };
const seasonIcon = (s) => ['spring', 'summer', 'autumn', 'winter'][s];

// ---------- partiklar: bin som flyger, siffror som stiger ----------
const fx = [];
export function spawnText(x, y, s, col = PAL.g1) { fx.push({ k: 'txt', x, y, s, col, t: 0, life: 1.6 }); }
function spawnBee(x0, y0, x1, y1, life = 1.4) { fx.push({ k: 'bee', x0, y0, x1, y1, t: 0, life, wob: Math.random() * 6 }); }
function drawFx(c, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; if (f.t >= f.life) { if (f.k === 'drop') G.bump = G.t; fx.splice(i, 1); continue; }
    if (f.t < 0) continue;
    const u = f.t / f.life;
    if (f.k === 'drop') { const T = H.honeyAt || { x: 20, y: 20 }, e = u * u, x = Math.round(f.x0 + (T.x - f.x0) * e + Math.sin(u * Math.PI) * 14), y = Math.round(f.y0 + (T.y - f.y0) * e - Math.sin(u * Math.PI) * 10); rect(c, x - 1, y - 1, 4, 4, PAL.tr3); rect(c, x, y, 2, 2, PAL.g3); rect(c, x, y, 1, 1, PAL.g1); continue; }
    if (f.k === 'txt') text(c, f.s, f.x, f.y - u * 18, { align: 'c', color: f.col, outline: PAL.bk5 });
    else if (f.k === 'bee') { const x = f.x0 + (f.x1 - f.x0) * u + Math.sin(u * 9 + f.wob) * 3, y = f.y0 + (f.y1 - f.y0) * u + Math.cos(u * 7 + f.wob) * 3; drawBee(c, x, y, G.t + f.wob, f.x1 < f.x0); }
    else if (f.k === 'glint') { const gx = Math.round(f.x - 6 + u * 30); for (let yy = 0; yy < 18; yy++) { const xx = gx + Math.floor((18 - yy) / 3); if (xx >= f.x + 2 && xx < f.x + 18 && yy > 1 && yy < 17) { rect(c, xx, f.y + yy, 2, 1, PAL.cream); } } }
    else if (f.k === 'flake') { const d = u * 16, x = Math.round(f.x + Math.cos(f.a) * d), y = Math.round(f.y + Math.sin(f.a) * d + u * u * 14); rect(c, x, y, 2, 1, u < 0.5 ? PAL.g1 : PAL.g2); }
    else if (f.k === 'spark') { const a = 1 - u; rect(c, f.x + Math.cos(f.a) * u * 10, f.y + Math.sin(f.a) * u * 10, 2, 2, a > 0.5 ? PAL.cream : PAL.g2); }
  }
}
function sparks(x, y, n = 10) { for (let i = 0; i < n; i++) fx.push({ k: 'spark', x, y, a: (i / n) * Math.PI * 2, t: 0, life: 0.6 }); }

// ---------- kupans layout ----------
export const H = {};
function layout() {
  const top = V.top;
  H.hudY = top + 2; H.hudH = 34;
  H.tabY = V.H - V.bot - 32;
  H.meterY = H.tabY - 58;                           // vintermålet och ängsraden ligger nere vid flikarna
  const y0 = H.hudY + H.hudH + 14, room = H.meterY - 18 - y0;
  H.combX = Math.round((V.W - COMB_W) / 2); H.combY = y0 + Math.max(0, Math.round((room - COMB_H) / 1.9));
  H.ent = { x: Math.round(V.W / 2 + 46), y: H.combY + COMB_H + 7 };
  H.cav = { x: H.combX - 4, y: H.combY - 4, w: COMB_W + 8, h: COMB_H + 6 };
}
const cellCenter = (q, r) => { const p = cellXY(q, r); return { x: H.combX + p.x + 10, y: H.combY + p.y + 9 }; };
export function cellRect(q, r) { const p = cellXY(q, r); return { x: H.combX + p.x, y: H.combY + p.y, w: 20, h: 18 }; }

// ---------- händelser från simuleringen (main.js skickar hit) ----------
export function onEvent(e) {
  if (G.screen !== 'hive' && G.screen !== 'meadow') return;
  if (e.t === 'trip') {
    const n = Math.min(4, Math.max(1, Math.round(e.a / 3)));
    for (let i = 0; i < n; i++) spawnBee(V.W + 8 + i * 6, H.ent.y + 30 - i * 5, H.ent.x, H.ent.y, 1.1 + i * 0.15);
    // a1: honungen flyger som droppar upp till honungsräknaren, som studsar när de kommer fram
    if (G.screen === 'hive' && e.honey >= 1) setTimeout(() => { spawnText(H.ent.x, H.ent.y - 10, `+${Math.round(e.honey)}`); play('dropp', 0.5); if (H.honeyAt) for (let i = 0; i < Math.min(5, 2 + Math.floor(e.honey / 15)); i++) fx.push({ k: 'drop', x0: H.ent.x + i * 2 - 4, y0: H.ent.y - 8, t: -i * 0.07, life: 0.75 }); }, 1100);
    else if (G.screen === 'hive' && e.honey < 1 && e.pollen < 1) setTimeout(() => spawnText(H.ent.x, H.ent.y - 10, L(['Full!', 'Fullt!']), PAL.r0), 1100);
  }
  if (e.t === 'bee') { const b = Object.entries(S.cells).find(([, v]) => v.k === 'BA'); if (b) { const [q, r] = b[0].split(',').map(Number), p = cellCenter(q, r); spawnText(p.x, p.y - 6, L(['+1 bee', '+1 bi']), PAL.cream); sparks(p.x, p.y); } play('nytt_bi', 0.6); }
  // a3: ett glansband sveper över cellen och små vaxflagor flyger när den är klar
  if (e.t === 'built') { play('bygg'); G.combDirty = true; if (e.q != null && G.screen === 'hive') { const r = cellRect(e.q, e.r); fx.push({ k: 'glint', x: r.x, y: r.y, t: 0, life: 0.45 }); for (let i = 0; i < 7; i++) fx.push({ k: 'flake', x: r.x + 10, y: r.y + 9, a: -Math.PI / 2 + (i - 3) * 0.45, t: 0, life: 0.7 }); } }
  if (e.t === 'full') { say1(L(['The honey stores are full! Build more stores.', 'Honungsförrådet är fullt! Bygg fler förråd.']), 'info'); play('fullt'); }
  // lappen om ängen väntar tills drottningen har pratat klart (m4, main.js onSeason)
  if (e.t === 'wilt') G.wiltMsg = e.moved > 0 && e.to ? L(['{0} have finished blooming – the bees flew on to {1}.', '{0} har blommat ut – bina flög vidare till {1}.'], L(PATCHES[e.id].name), L(PATCHES[e.to].name)) : L(['{0} have finished blooming – {1} bees came home.', '{0} har blommat ut – {1} bin kom hem.'], L(PATCHES[e.id].name), e.n);
  if (e.t === 'season') { play('sasong'); G.onSeason?.(e.s); }
}

// ---------- kupan (startskärmen) ----------
let sel = null, combSig = '', combImg = null;
const bees = [];   // bin som kryper på kakan (de som är hemma)
function combImage() {
  const C = caps(), fill = Math.min(1, S.res.honey / Math.max(1, C.honey)), fr = Math.floor(G.t * 2) % 2;
  const list = Object.entries(S.cells).map(([k, v]) => { const [q, r] = k.split(',').map(Number); return { q, r, k: v.k, lvl: v.lvl, b: Math.min(BUILD_TIME, Math.round(v.b * 4) / 4), fill: Math.round(fill * 6) / 6, brood: S.broodT, frame: fr }; });
  const sig = list.map((v) => `${v.q}${v.r}${v.k}${v.lvl}${v.b}`).join('') + `|${list[0]?.fill}|${S.broodT > 0.75 ? 1 : 0}|${fr}|${combSkin()}`;
  if (sig !== combSig) { combSig = sig; combImg = combCanvas(sig, list, combSkin()); }
  return combImg;
}
function hud(c) {
  const C = caps(), s = season(), x = V.cx + 2, w = V.cw - 4, y = H.hudY;
  panel(c, x, y, w, H.hudH, 'wood');
  icon(c, seasonIcon(s), x + 5, y + 3);
  text(c, fit(`${L(SEASONS[s])} · ${L(['day {0}', 'dag {0}'], dayOfSeason())}`, w - 94), x + 23, y + 5, { color: PAL.cream, outline: PAL.tr4 });
  // räknare över hela bredden (rapporten 18 dec, u2): värde/tak när det får plats, annars värdet; en stapel visar hur fullt
  const cy = y + 20, cols = [['honey', S.res.honey, C.honey], ['pollen', S.res.pollen, C.pollen], ['wax', S.res.wax, C.wax], ['bee', S.bees, C.bees]];
  // bredden följer texten: får alla «värde/tak» plats delas resten lika, annars lika breda med bara värdet
  const both = cols.map(([, v, cap]) => `${fmt(v)}/${fmt(cap)}`), need = both.map((t) => textW(t) + 15), room = w - 8;
  const sum = need.reduce((a, b) => a + b, 0), fits = sum <= room;
  const ws = fits ? need.map((n) => n + Math.floor((room - sum) / 4)) : cols.map(() => Math.floor(room / 4));
  let xx = x + 4;
  cols.forEach(([k, v, cap], i) => {
    const bw = ws[i] - 3;
    rect(c, xx, cy - 1, bw, 12, PAL.tr3); icon8(c, k, xx + 1, cy);
    const full = v >= cap - 0.5;
    const s = fits ? both[i] : fmt(v), hop = k === 'honey' && G.t - (G.bump ?? -9) < 0.16 ? -1 : 0;
    if (k === 'honey') H.honeyAt = { x: xx + 4, y: cy + 3 };
    text(c, s, xx + 11, cy + 1 + hop, { color: full ? PAL.r0 : hop ? PAL.g1 : PAL.cream });
    const f = Math.max(0, Math.min(1, v / Math.max(1, cap)));
    rect(c, xx + 1, cy + 9, Math.round((bw - 2) * f), 1, full ? PAL.r0 : PAL.g2);
    // p3: honungsräknaren öppnar butiken (ett litet «+» i hörnet), tryckytan täcker hela räknaren
    if (k === 'honey') { hit(xx - 2, cy - 4, bw + 4, 18, () => openShop()); rect(c, xx + 5, cy + 6, 5, 3, PAL.bk5); rect(c, xx + 6, cy + 7, 3, 1, PAL.cream); rect(c, xx + 7, cy + 6, 1, 3, PAL.cream); }
    xx += ws[i];
  });
  // gåva och inställningar uppe i årstidsraden, så att alla fyra räknare syns (tryckytan är 22×22 = 44 punkter)
  // s1: dagens uppdrag (boken), med prick när något kan hämtas
  if (!G.guide) iconButton(c, x + w - 64, y + 2, 'book', () => { G.show('quests'); G.st8('uppdrag_oppnad'); }, { size: 16, kind: questReady() ? 'honey' : 'wood', dot: questReady() });
  iconButton(c, x + w - 42, y + 2, 'gift', () => G.show('gift'), { size: 16, kind: giftReady() ? 'honey' : 'wood', dot: giftReady() });
  iconButton(c, x + w - 20, y + 2, 'gear', () => G.show('settings'), { size: 16 });
}
function seasonBar(c) {
  // tunn kalender under HUD: tolv dagar, årstidernas färger, en markör
  const x = V.cx + 8, w = V.cw - 16, y = H.hudY + H.hudH + 3, f = S.yt / yearLen();
  const cols = [PAL.gr1, PAL.g3, PAL.r1];
  for (let i = 0; i < 3; i++) rect(c, x + Math.round(i * w / 3), y, Math.round(w / 3) - 1, 4, cols[i]);
  rect(c, x, y + 4, w, 1, PAL.bk5);
  const mx = x + Math.round(f * (w - 3));
  rect(c, mx - 1, y - 2, 5, 8, PAL.bk5); rect(c, mx, y - 1, 3, 6, PAL.cream);
  text(c, L(['Year {0}', 'År {0}'], S.year), x + w, y - 1 + 0, { align: 'r', color: PAL.cream, outline: PAL.bk5 });
}
// s5: dekoren runt hålet. Hålets kant är samma superellips som treeCanvas ritar (exponent 2,6), så att mossa och
// svampar står på kanten. Lyktorna hänger på stammen ovanför hålet och lyser med ett svagt fladder.
function rim(t) {
  const cav = H.cav, cx = cav.x + cav.w / 2, cy = cav.y + cav.h / 2, RX = cav.w / 2 + 6, RY = cav.h / 2 + 5, e = 2 / 2.6;
  const co = Math.cos(t), si = Math.sin(t);
  return { x: Math.round(cx + RX * Math.sign(co) * Math.pow(Math.abs(co), e)), y: Math.round(cy + RY * Math.sign(si) * Math.pow(Math.abs(si), e)) };
}
function drawDecor(c, s) {
  const cav = H.cav, deg = Math.PI / 180;
  if (decorOn('moss')) {
    // tuvor på hålets golv (inne) och på stammen ovanför hålets övre kant
    [[88, 0, 11], [66, 1, 11], [236, 2, 9], [304, 1, 9]].forEach(([a, i, dy]) => { const p = rim(a * deg); blit(c, decorSprite('moss_' + i, s), p.x - 8, p.y - dy); });
  }
  if (decorOn('fungi')) {
    const lx = Math.max(1, cav.x - 23), cy = cav.y + cav.h / 2;
    [[-12, 1], [-2, 0], [8, 2]].forEach(([dy, dx]) => blit(c, decorSprite('shelf', s), lx + dx, cy + dy));
    [[160, 0], [168, 5]].forEach(([a, d]) => { const p = rim(a * deg); blit(c, decorSprite('toad', s), p.x - 1 + d, p.y - 13); });
  }
  if (decorOn('pots')) { const p = rim(122 * deg); blit(c, decorSprite('pots', s), p.x - 22, p.y - 14); }
  if (decorOn('lanterns')) {
    const top = Math.max(H.hudY + H.hudH + 9, cav.y - 26), night = s >= 2 ? 1.5 : 1;
    [rim(232 * deg).x - 3, rim(308 * deg).x - 8].forEach((x, i) => {
      const sw = Math.round(Math.sin(G.t * 1.2 + i * 2) * 0.6), ly = top + 5;
      rect(c, x + 5, top, 1, 5, PAL.bk5); rect(c, x + 3, top - 1, 5, 1, PAL.s2);
      const f = 0.10 + 0.04 * Math.sin(G.t * 7 + i * 3) + 0.02 * Math.sin(G.t * 13 + i);
      c.fillStyle = `rgba(255,214,120,${(f * night).toFixed(3)})`;
      c.fillRect(x + sw - 5, ly + 1, 21, 17); c.fillRect(x + sw - 2, ly - 2, 15, 23);
      blit(c, decorSprite('lantern', s), x + sw - 1, ly - 1);
    });
  }
}
export function drawHive(c, dt) {
  layout();
  const s = season();
  blit(c, treeCanvas(V.W, V.H, H.cav, H.ent, s), 0, 0);
  if (s === 2) leaves(c, 0, V.top, V.W, H.combY - V.top, G.t, 8);
  drawDecor(c, s);
  hud(c); seasonBar(c);
  // kakan
  const img = combImage();
  shadow(c, H.combX + COMB_W / 2, H.combY + COMB_H + 2, COMB_W / 2 - 10, 3, 0.3);
  blit(c, img, H.combX, H.combY);
  // drottningen i sin kammare
  const qc = cellCenter(CENTER.q, CENTER.r);
  // s4: leder spelaren veckans honungstävling bland vännerna får kupan en krona
  const fl = fr.list?.vanner || [], wk = weekHoney();
  if (fl.length && wk.h > 0 && fl.every((f) => f.vk !== wk.k || f.vh <= wk.h)) icon(c, 'crown', H.combX + COMB_W / 2 - 8, H.combY - 14);
  drawBee(c, qc.x + Math.round(Math.sin(G.t * 0.8) * 1.5), qc.y + 1, G.t * 0.4, Math.sin(G.t * 0.3) > 0, true);
  // tomma byggplatser
  const sl = slots(), afford = S.res.wax >= nextCost();
  for (const p of sl) {
    const r = cellRect(p.q, p.r), on = afford && Math.floor(G.t * 1.5 + p.q) % 3 !== 0;
    blit(c, slotSprite(on), r.x, r.y);
  }
  // celler och byggplatser att trycka på: en tryckyta över kakan + 12 bildpunkter runt om, trycket går till närmaste
  // cell eller byggplats (rapporten 18 dec, u3: cellerna var 16×14 och platserna 20×18, under Apples 44 punkter)
  const mal = [...sl.map((p) => ({ q: p.q, r: p.r, ny: true })), ...Object.keys(S.cells).map((k) => { const [q, r] = k.split(',').map(Number); return { q, r }; })];
  hit(H.combX - 12, H.combY - 12, COMB_W + 24, COMB_H + 24, (tp) => {
    let best = null, bd = 1e9;
    for (const m of mal) { const p = cellCenter(m.q, m.r), d = Math.hypot(tp.x - p.x, tp.y - p.y); if (d < bd) { bd = d; best = m; } }
    if (!best || bd > 22) return;
    play('klick'); sel = { q: best.q, r: best.r };
    if (best.ny) { G.show('build', { q: best.q, r: best.r }); if (G.guide === 1) G.guideNext(2); } else G.show('cell', { q: best.q, r: best.r });
  }, { quiet: true });
  if (sel && G.modal) { const r = cellRect(sel.q, sel.r); if (Math.floor(G.t * 3) % 2) blit(c, selSprite(), r.x - 1, r.y - 1); }
  // bin som kryper på kakan (de som är hemma, högst 10)
  const show = Math.min(10, home());
  while (bees.length < show) { const ks = Object.keys(S.cells), k = ks[Math.floor(Math.random() * ks.length)], [q, r] = k.split(',').map(Number), p = cellCenter(q, r); bees.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, w: 0 }); }
  bees.length = show;
  for (const b of bees) {
    if (Math.hypot(b.tx - b.x, b.ty - b.y) < 1) { b.w -= dt; if (b.w <= 0) { const ks = Object.keys(S.cells), k = ks[Math.floor(Math.random() * ks.length)], [q, r] = k.split(',').map(Number), p = cellCenter(q, r); b.tx = p.x + (Math.random() * 8 - 4); b.ty = p.y + (Math.random() * 6 - 3); b.w = 1 + Math.random() * 3; } }
    else { const d = Math.hypot(b.tx - b.x, b.ty - b.y), sp = Math.min(d, 9 * dt); b.x += (b.tx - b.x) / d * sp; b.y += (b.ty - b.y) / d * sp; }
    drawBee(c, b.x, b.y, b.w > 0 ? 0 : G.t, b.tx < b.x);
  }
  // bin ut genom flustret
  if (out() > 0 && Math.random() < dt * Math.min(3, out() / 4)) spawnBee(H.ent.x, H.ent.y, V.W + 10, H.ent.y - 30 - Math.random() * 40, 1.3);
  drawFx(c, dt);
  nextStep(c);
  meter(c);
  meadowBar(c);
  tabs(c);
}
// ---------- nästa steg: en vaxplatta i den tomma barken under kakan (rapporten 18 dec, u3) ----------
function sendNow() { const hm = home(), n = sendAll(); if (n) { play('bi_ut'); say1(L(['{0} bees flew out.', '{0} bin flög ut.'], n), 'good'); G.st8('skicka_alla'); } else say1(hm ? L(['No meadow is blooming with room right now.', 'Ingen äng blommar med plats just nu.']) : L(['All bees are already out.', 'Alla bin är redan ute.'])); }
export function nextHint() {
  if (G.guide || talking()) return null;
  if (canWinter() && goalFrac() >= 1) return { icon: 'snow', s: L(['Winter is waiting – tap Winter', 'Vintern väntar – tryck på Vinter']), fn: () => G.show('winter', {}) };
  if (caps().honey < winterNeed() && slots().length) return { icon: 'honey', s: L(['The stores can\'t hold the goal – build a honey store', 'Förrådet rymmer inte målet – bygg ett honungsförråd']), fn: () => G.show('build', { k: 'HO' }) };
  const hm = home();
  if (hm >= 5 && sendRoom() > 0) return { icon: 'meadow', s: L(['{0} bees are home – send them out', '{0} bin är hemma – skicka ut dem'], hm), fn: sendNow };
  if (S.res.wax >= nextCost() && slots().length) return { icon: 'build', s: L(['You have wax for a new cell – build', 'Du har vax till en ny cell – bygg']), fn: () => G.show('build', {}) };
  return null;
}
function nextStep(c) {
  const h = nextHint(); if (!h) return;
  const top = H.combY + COMB_H + 16, bot = H.meterY - 4;
  if (bot - top < 20) return;
  const lines = wrap(h.s, V.cw - 44), lh = Math.max(20, lines.length * LINE + 6), w = Math.min(V.cw - 8, Math.max(...lines.map((l) => textW(l))) + 32);
  if (bot - top < lh + 2) return;
  const x = Math.round(V.W / 2 - w / 2), y = Math.round(bot - lh - Math.max(0, (bot - top - lh) / 2 - 2)), bob = Math.round(Math.sin(G.t * 2.5));
  const d = hit(x, y - 4, w, lh + 8, h.fn);
  panel(c, x, y + bob + (d ? 1 : 0), w, lh, 'wax');
  icon(c, h.icon, x + 4, y + bob + Math.round(lh / 2) - 9 + (d ? 1 : 0));
  const ty = y + bob + Math.round((lh - lines.length * LINE) / 2) + 1 + (d ? 1 : 0);
  lines.forEach((l, i) => text(c, l, x + 23, ty + i * LINE, { color: PAL.bk5 }));
}
function meter(c) {
  const x = V.cx + 4, w = V.cw - 8, y = H.meterY, need = winterNeed(), f = goalFrac(), cap = caps().honey;
  panel(c, x, y, w, 26, 'paper');
  icon(c, 'snow', x + 4, y + 5);
  const lab = L(['Winter goal {0}/{1}', 'Vintermål {0}/{1}'], fmt(S.res.honey), fmt(need));
  text(c, lab, x + 22, y + 4, { color: PAL.bk4 });
  const bx = x + 22, bw = w - 28 - (canWinter() ? 54 : 0), by = y + 15;
  rect(c, bx, by, bw, 6, PAL.bk4); rect(c, bx + 1, by + 1, bw - 2, 4, PAL.pp3);
  rect(c, bx + 1, by + 1, Math.round((bw - 2) * f), 4, f >= 1 ? PAL.gr1 : PAL.g3); rect(c, bx + 1, by + 1, Math.round((bw - 2) * f), 1, f >= 1 ? PAL.gr0 : PAL.g1);
  // förrådets tak som en streckmarkering när det inte räcker till målet
  if (cap < need) { const mx = bx + 1 + Math.round((bw - 2) * cap / need); rect(c, mx, by - 2, 1, 10, PAL.r2); }
  if (canWinter()) button(c, x + w - 56, y + 4, 52, 18, L(['Winter', 'Vinter']), () => G.show('winter'), { kind: f >= 1 ? 'leaf' : 'red', icon: 'snow' });
  hit(x, y, w - (canWinter() ? 58 : 0), 26, () => { G.show('goal'); if (G.guide === 6) G.guideNext(7); }, { quiet: false });
  if (G.guide === 6) guideArrow(c, x + w / 2, y + 2, L(['Fill the stores before autumn ends. Tap here.', 'Fyll förrådet innan hösten tar slut. Tryck här.']), { x, y, w: w - (canWinter() ? 58 : 0), h: 26 });
}
function meadowBar(c) {
  const x = V.cx + 4, w = V.cw - 8, y = H.meterY + 29, o = out(), hm = home();
  const df = dailyFlower();
  button(c, x, y, w - 58, 22, '', () => goMeadow(), { kind: 'leaf' });
  icon(c, 'meadow', x + 4, y + 2);
  text(c, fit(L(['Meadow: {0} out · {1} home', 'Ängen: {0} ute · {1} hemma'], o, hm), w - 84), x + 22, y + 3, { color: PAL.cream, outline: '#26421e' });
  const next = Object.keys(S.assign).map((id) => tripTime(id) - (S.trips[id] || 0)).sort((a, b) => a - b)[0];
  // p5: Blomsterregn visar tiden kvar (och växlar med nästa hemkomst var 3:e sekund), med rosa blad som faller över raden
  const bl = bloomLeft(), visaBl = bl > 0 && (next == null || Math.floor(G.t / 3) % 2 === 0);
  const blTid = bl >= 3600 ? L(['{0} h {1} min', '{0} h {1} min'], Math.floor(bl / 3600), Math.floor((bl % 3600) / 60)) : mmss(bl);
  text(c, fit(visaBl ? L(['Flower rain ×2 · {0}', 'Blomsterregn ×2 · {0}'], blTid) : next != null ? L(['Next home in {0}', 'Nästa hem om {0}'], mmss(next)) : L(['Today: {0} ×2', 'I dag: {0} ×2'], L(PATCHES[df].name)), w - 84), x + 22, y + 12, { color: visaBl ? PAL.r0 : PAL.g1 });
  if (bl > 0) for (let i = 0; i < 7; i++) { const px = x + 6 + ((i * 37 + G.t * 9) % (w - 66)), py = y + ((i * 13 + G.t * 7) % 20); rect(c, Math.round(px), Math.round(py), 2, 1, i % 2 ? PAL.r0 : '#ffd8e4'); }
  button(c, x + w - 54, y, 54, 22, L(['Send', 'Skicka']), () => { const n = sendAll(); if (n) { play('bi_ut'); say1(L(['{0} bees flew out.', '{0} bin flög ut.'], n), 'good'); G.st8('skicka_alla'); } else say1(hm ? L(['No meadow is blooming with room right now.', 'Ingen äng blommar med plats just nu.']) : L(['All bees are already out.', 'Alla bin är redan ute.'])); }, { kind: hm ? 'honey' : 'dark', dot: hm > 0 && S.days.length > 0 });
}
// svärmbin som väntar: frågar servern högst var 5:e minut, och bara om spelaren har vänner (rapporten 18 dec, u6)
let svT = -1e9;
function svarmVantar() {
  if (G.t - svT > 300) { svT = G.t; const c = vanner.cachad(); if (c?.vanner?.length) vanner.lista().then((l) => { if (l && !l.cachad) { fr.list = l; } }).catch(() => {}); }
  return (fr.list?.gavor | 0) > 0;
}
function tabs(c) {
  const y = H.tabY, w = Math.floor((V.cw - 8) / 4), x0 = V.cx + 4;
  const T = [
    ['build', L(['Build', 'Bygg']), () => { G.show('build', {}); if (G.guide === 1) G.guideNext(2); }, S.res.wax >= nextCost() && slots().length > 0],
    ['meadow', L(['Meadow', 'Ängen']), () => goMeadow(), home() > 0],
    ['shop', L(['Shop', 'Butik']), () => openShop(), starterOn() || (S.res.honey >= caps().honey - 0.5 && !owns('bigstore'))],
    ['friends', L(['Friends', 'Vänner']), () => G.show('friends'), svarmVantar()],
  ];
  T.forEach(([ic, lab, fn, dt], i) => {
    const x = x0 + i * w, d = hit(x, y, w - 2, 30, () => { if (G.nyhet?.tab === ic) G.nyhet = null; fn(); });
    plate(c, x, y, w - 2, 30, { e: PAL.bk5, f: i === 1 ? PAL.gr3 : PAL.tr1, l: i === 1 ? PAL.gr1 : PAL.tr0, m: i === 1 ? PAL.gr5 : PAL.tr3 }, d);
    icon(c, ic === 'build' ? 'build' : ic, x + Math.round((w - 2 - 16) / 2), y + 2 + (d ? 2 : 0));
    text(c, lab, x + Math.round((w - 2) / 2), y + 19 + (d ? 2 : 0), { align: 'c', color: PAL.cream, outline: i === 1 ? '#26421e' : PAL.tr4 });
    if (dt) dot(c, x + w - 9, y - 2);
  });
  if (G.guide === 1 || G.guide === 2) guideArrow(c, x0 + w / 2, y, L(['Build a wax workshop: tap Build.', 'Bygg en vaxverkstad: tryck på Bygg.']), { x: x0, y, w: w - 2, h: 30 });
  // m5: pilen till det som är nytt i år (en gång, högst 25 s, inte under guiden)
  const ny = G.nyhet;
  if (ny && (G.guide || G.t - ny.t > 25)) { if (!G.guide) G.nyhet = null; }
  else if (ny && !G.modal) {
    const i = T.findIndex((t) => t[0] === ny.tab), x = x0 + i * w;
    if (i >= 0) {
      bubble(c, x + Math.round((w - 2) / 2), y, ny.msg);
      if (Math.floor(G.t * 3) % 2) { rect(c, x - 2, y - 2, w + 2, 1, PAL.g1); rect(c, x - 2, y + 31, w + 2, 1, PAL.g1); rect(c, x - 2, y - 2, 1, 34, PAL.g1); rect(c, x + w - 1, y - 2, 1, 34, PAL.g1); }
    }
  }
  // m1: medan vaxverkstaden byggs (4 s) tonas inget ner, så att spelaren ser cellen växa fram
  if (G.guide === 3 && G.guideWait > G.t) guideArrow(c, V.W / 2, H.combY + 4, L(['Look – the bees are building your wax workshop!', 'Titta – bina bygger din vaxverkstad!']), null);
  else if (G.guide === 3) guideArrow(c, x0 + w * 1.5, y, L(['The bees need flowers. Tap Meadow.', 'Bina behöver blommor. Tryck på Ängen.']), { x: x0 + w, y, w: w - 2, h: 30 });
}
export function goMeadow() { G.go('meadow'); play('blomma'); ambience('amb_ang'); G.st8('angen'); if (G.guide === 3) G.guideNext(4); else { maybeEvent(); maybeWild(); } }
// s3: en vild bisort som inte finns i albumet kan sitta på ängen (35 % per besök, efter guiden)
let wild = null;
export function maybeWild(force) {
  if (G.guide || !S.seen.guide || (mev && !force)) return;   // aldrig samtidigt som en händelse på ängen
  const s = season(), val = Object.keys(WILD).filter((k) => !S.album?.[k] && WILD[k].s.includes(s));
  if (!val.length || (!force && Math.random() > 0.35)) return;
  wild = { k: force || val[Math.floor(Math.random() * val.length)], t: G.t, sx: Math.random() };
}
function drawWild(c, k, x, y, t) {
  // större och rundare än arbetsbina (12–16 bildpunkter), så att sorten syns på ängen och i albumet
  x = Math.round(x); y = Math.round(y);
  const f = Math.floor(t * 8) % 2, big = k === 'humla' || k === 'snickarbi', w = big ? 14 : k === 'murarbi' ? 12 : 10, h = big ? 10 : 8;
  const wing = k === 'snickarbi' ? '#8a6ab0' : '#e8eef8';
  shadow(c, x, y + h / 2 + 4, w / 2, 1, 0.25);
  rect(c, x - 3, y - h / 2 - 4 - f, 5, 4, wing); rect(c, x + 1, y - h / 2 - 4 + f, 5, 4, wing === '#e8eef8' ? PAL.cream : wing);
  const L0 = x - w / 2, T0 = y - h / 2;
  rect(c, L0 + 1, T0, w - 2, h, PAL.bk5); rect(c, L0, T0 + 1, w, h - 2, PAL.bk5);   // kontur, rundad
  const band = (bx, bw, col) => rect(c, L0 + bx, T0 + 1, bw, h - 2, col);
  if (k === 'humla') { band(1, 3, PAL.bk4); band(4, 3, PAL.g2); band(7, 3, PAL.bk4); band(10, 3, PAL.cream); rect(c, L0 + 4, T0 + 1, 3, 1, PAL.g1); }
  if (k === 'snickarbi') { band(1, 12, '#23222e'); rect(c, L0 + 3, T0 + 2, 6, 1, '#5a5a7a'); }
  if (k === 'murarbi') { band(1, 4, '#20263a'); band(5, 6, PAL.r1); rect(c, L0 + 5, T0 + 1, 6, 1, PAL.r0); }
  if (k === 'sandbi') { band(1, 3, PAL.tr4); band(4, 5, PAL.tr1); rect(c, L0 + 5, T0 + 1, 1, h - 2, PAL.g1); rect(c, L0 + 7, T0 + 1, 1, h - 2, PAL.g1); }
  rect(c, L0 + 2, T0 + 2, 1, 1, PAL.cream);   // ögat
  rect(c, L0 - 2, T0 - 1, 1, 2, PAL.bk5); rect(c, L0 - 1, T0 + 1, 1, 1, PAL.bk5);   // antenn
}
function drawWildOn(c, x0, y0, w) {
  if (!wild || G.screen !== 'meadow') return;
  const age = G.t - wild.t, x = x0 + 30 + wild.sx * (w - 60) + Math.sin(G.t * 0.8) * 6, y = y0 + 46 + Math.abs(Math.sin(G.t * 1.3)) * -3;
  drawWild(c, wild.k, x, y, G.t);
  hit(x - 20, y - 18, 40, 36, () => { if (befriend(wild.k)) { play('las_upp'); sparks(x, y, 10); G.show('reward', { icon: 'star', title: L(WILD[wild.k].name), body: L(['A new bee in your album! Every wild bee gives +3% nectar for good.', 'En ny bi i ditt album! Varje vild bi ger +3 % nektar för alltid.']) }); G.st8('album_' + wild.k); } wild = null; });
  if (age < 10) bubble(c, x, y - 12, L(['A wild bee: {0}! Tap to befriend it.', 'Ett vilt bi: {0}! Tryck för att bli vänner.'], L(WILD[wild.k].name)));
  if (age > 40) wild = null;
}
// ---------- s2: händelser på ängen (högst en per besök, minst 3 minuter mellan, aldrig under guiden) ----------
let mev = null, mevT = -1e9;
export function maybeEvent(force) {
  if (G.guide || !S.seen.guide || (!force && (G.t - mevT < 180 || Math.random() > 0.6))) return;
  const s = season(), dag = new Date().toDateString(), val = [];
  if (s >= 1) val.push('wasps');
  if (s === 1 && !(S.rain > 0)) val.push('rain');
  if (s <= 1 && S.seen.svarmDag !== dag) val.push('swarm');
  const k = force || val[Math.floor(Math.random() * val.length)]; if (!k) return;
  mevT = G.t;
  if (k === 'wasps') mev = { k, t: G.t, w: [0, 1, 2].map((i) => ({ i, gone: false, ph: Math.random() * 6 })) };
  if (k === 'rain') { S.rain = 30; persist(); mev = { k, t: G.t }; say1(L(['Summer rain! The bees wait inside – afterwards the flowers give double nectar.', 'Sommarregn! Bina väntar inne – efteråt ger blommorna dubbel nektar.'])); }
  if (k === 'swarm') { S.seen.svarmDag = dag; persist(); mev = { k, t: G.t }; }
  G.st8('handelse_' + k);
}
function drawWasp(c, x, y, t) {
  x = Math.round(x); y = Math.round(y);
  // smal, randig och större än bina (12×9), med vingar som slår och en gadd
  const f = Math.floor(t * 20) % 2;
  shadow(c, x, y + 9, 5, 1, 0.25);
  rect(c, x - 2, y - 5 - f, 4, 3, PAL.cream); rect(c, x + 1, y - 6 + f, 4, 3, '#e8eef8');
  rect(c, x - 7, y - 2, 4, 5, PAL.bk5); rect(c, x - 6, y - 1, 2, 3, PAL.g2);   // huvud
  rect(c, x - 3, y - 1, 3, 3, PAL.bk5);                                         // midja
  rect(c, x, y - 2, 7, 6, PAL.bk5); rect(c, x + 1, y - 1, 5, 4, PAL.g2); rect(c, x + 2, y - 1, 1, 4, PAL.bk5); rect(c, x + 4, y - 1, 1, 4, PAL.bk5);
  rect(c, x + 7, y + 1, 2, 1, PAL.bk5);
}
function drawEvent(c, x0, y0, w, h) {
  const e = mev; if (!e) return;
  const age = G.t - e.t;
  if (e.k === 'wasps') {
    let left = 0;
    for (const v of e.w) {
      if (v.gone) continue; left++;
      const x = x0 + w / 2 + Math.sin(G.t * 1.7 + v.ph) * (w / 2 - 24), y = y0 + 30 + v.i * 34 + Math.cos(G.t * 2.3 + v.ph) * 12;
      drawWasp(c, x, y, G.t + v.i);
      hit(x - 14, y - 14, 28, 28, () => { v.gone = true; const g = 15 + 10 * S.year; S.res.honey = Math.min(caps().honey, S.res.honey + g); spawnText(x, y - 6, `+${g}`); play('klick'); sparks(x, y, 6); });
    }
    if (left && age < 2.5) bubble(c, V.W / 2, y0 + 20, L(['Wasps! Tap them to chase them away.', 'Getingar! Tryck på dem för att jaga bort dem.']));
    if (!left) { say1(L(['The wasps are gone – the bees thank you!', 'Getingarna är borta – bina tackar dig!']), 'good'); G.st8('getingar_borta'); mev = null; }
    else if (age > 20) mev = null;   // de flyger själva till slut, utan att ta något
  } else if (e.k === 'rain') {
    if (!(S.rain > 0)) { mev = null; return; }
    for (let i = 0; i < 90; i++) { const rx = Math.round((i * 53 + G.t * 90) % V.W), ry = Math.round(y0 + ((i * 97 + G.t * 220) % h)); rect(c, rx, ry, 1, 5, '#dcecfa'); }
    text(c, L(['Rain: {0} s', 'Regn: {0} s'], Math.ceil(S.rain)), V.W / 2, y0 + 4, { align: 'c', color: PAL.cream, outline: PAL.bk5 });
  } else if (e.k === 'swarm') {
    const cx = V.W / 2 + Math.sin(G.t * 0.7) * 30, cy = y0 + h / 2 + Math.cos(G.t * 0.9) * 20;
    for (let i = 0; i < 9; i++) drawBee(c, cx + Math.cos(G.t * 3 + i * 0.7) * (8 + (i % 3) * 5), cy + Math.sin(G.t * 3.4 + i) * (6 + (i % 2) * 4), G.t + i, i % 2 === 0);
    hit(cx - 24, cy - 22, 48, 44, () => { S.bees += 3; persist(); play('gava'); say1(L(['A wild swarm moved in: +3 bees!', 'En vild svärm flyttade in: +3 bin!']), 'good'); sparks(cx, cy, 12); G.st8('svarm_inflyttad'); mev = null; });
    if (age < 12) bubble(c, cx, cy - 18, L(['A swarm wants to move in – tap it!', 'En svärm vill flytta in – tryck på den!']));
    if (age > 25) mev = null;
  }
}
export function openShop(mark = null, pitch = null) { G.show('shop', { mark, pitch }); G.st8('butik_oppnad'); }

// ---------- a5: banderollen när årstiden byts (glider in, står still, glider ut) ----------
export function drawBanner(c) {
  const b = G.banner; if (!b) return;
  const age = G.t - b.t; if (age > 2.4) { G.banner = null; return; }
  const msg = L([['Spring is here', 'Våren är här'], ['Summer is here', 'Sommaren är här'], ['Autumn is here', 'Hösten är här']][b.s] || ['', '']), w = textW(msg) + 44, h = 22;
  const inn = Math.min(1, age / 0.3), ut = Math.max(0, (age - 2.0) / 0.4), e = (v) => v * v * (3 - 2 * v);
  const x = Math.round(V.W / 2 - w / 2 + (1 - e(inn)) * -(V.W / 2 + w) + e(ut) * (V.W / 2 + w)), y = Math.round(V.top + 92);
  // löv, kronblad eller solgnistor som faller runt bandet
  const col = [[PAL.r1, PAL.cream], [PAL.g1, PAL.g2], [PAL.r1, PAL.g3]][b.s] || [PAL.cream, PAL.cream];
  for (let i = 0; i < 14; i++) { const lx = Math.round(V.W / 2 - w / 2 - 10 + ((i * 37) % (w + 20)) + Math.sin(age * 3 + i) * 4), ly = Math.round(y - 14 + ((i * 19 + age * 26) % 50)); rect(c, lx, ly, 2, 2, col[i % 2]); }
  panel(c, x, y, w, h, 'wood');
  rect(c, x - 4, y + 4, 4, 14, PAL.tr3); rect(c, x + w, y + 4, 4, 14, PAL.tr3);
  icon(c, seasonIcon(b.s), x + 5, y + 3);
  text(c, msg, x + 24, y + 7, { color: PAL.cream, outline: PAL.tr4 });
}

// ---------- guidens pil och pratbubbla ----------
// Grundregel 1c: skärmens kod anmäler stegets mål (t = knappens yta) med guideArrow; drawGuide ritar sedan, ovanpå allt,
// nedtoningen runt målet, en pulserande ram, pratbubblan och «Hoppa över», och släpper bara igenom tryck på målet och
// «Hoppa över». Ritas målet inte i en bildruta (t.ex. rutan stängd) spärras ingenting, så guiden kan aldrig låsa spelet.
let gm = null;
function guideArrow(c, x, y, msg, t) { gm = { x, y, msg, t }; }
function bubble(c, x, y, msg) {
  const bob = Math.round(Math.sin(G.t * 5) * 2), lines = wrap(msg, Math.min(170, V.cw - 30)), w = Math.max(...lines.map((l) => textW(l))) + 12, h = lines.length * LINE + 8;
  const bx = Math.round(Math.max(V.cx + 4, Math.min(V.cx + V.cw - w - 4, x - w / 2))), by = Math.round(y - h - 14 + bob);
  panel(c, bx, by, w, h, 'wax');
  lines.forEach((l, i) => text(c, l, bx + 6, by + 5 + i * LINE, { color: PAL.bk5 }));
  for (let i = 0; i < 5; i++) rect(c, x - 4 + i, by + h + i, 9 - i * 2, 1, PAL.g6);
  rect(c, x - 3, by + h, 7, 1, PAL.g1);
}
export function drawGuide(c, talking = false) {
  const g = gm; gm = null;
  if (!G.guide) return;
  // målet gäller bara när det syns överst: steg 2 ligger i byggrutan, de andra på skärmen utan ruta
  const visas = g && !talking && (G.modal ? G.modal === 'build' && G.guide === 2 : true);
  const sw = textW(L(['Skip guide', 'Hoppa över guiden'])) + 14, sx = V.cx + V.cw - sw - 4, sy = G.screen === 'meadow' ? V.H - V.bot - 19 : H.hudY + H.hudH + 12;
  if (visas && g.t) {
    const t = { x: Math.round(g.t.x), y: Math.round(g.t.y), w: Math.round(g.t.w), h: Math.round(g.t.h) };
    // nedtonat runt målet (fyra rutor), i spelets varma mörkbruna ton
    c.save(); c.globalAlpha = 0.6; c.fillStyle = PAL.bk5;
    c.fillRect(0, 0, V.W, t.y); c.fillRect(0, t.y + t.h, V.W, V.H - t.y - t.h);
    c.fillRect(0, t.y, t.x, t.h); c.fillRect(t.x + t.w, t.y, V.W - t.x - t.w, t.h);
    c.restore();
    // pulserande ram runt målet
    const p = Math.floor(G.t * 3) % 2;
    for (const [col, o] of [[PAL.g1, 1 + p], [PAL.bk5, 2 + p]]) {
      rect(c, t.x - o, t.y - o, t.w + o * 2, 1, col); rect(c, t.x - o, t.y + t.h + o - 1, t.w + o * 2, 1, col);
      rect(c, t.x - o, t.y - o, 1, t.h + o * 2, col); rect(c, t.x + t.w + o - 1, t.y - o, 1, t.h + o * 2, col);
    }
    guard(t, { x: sx, y: sy, w: sw, h: 16 });
  }
  if (visas) bubble(c, g.x, g.y, g.msg);
  button(c, sx, sy, sw, 16, L(['Skip guide', 'Hoppa över guiden']), () => G.guideSkip(), { kind: 'paper' });
}

// ---------- ängen ----------
let zoneSel = 0;
// miljöljudet just nu (sound.js ENV): kupan, humlorna i Äppelgläntan och Klöverfältet på sommaren, Ljungheden sommar och höst
export const valjZon = (i) => { zoneSel = i; };   // för proven
export function miljoNu() {
  if (G.screen !== 'meadow') return 'kupa';
  const z = ZONES[zoneSel]?.id, s = season();
  if (!zoneOpen(z)) return null;
  if ((z === 'glade' || z === 'clover') && s === 1) return 'ang';
  if (z === 'heath' && (s === 1 || s === 2)) return 'hed';
  return null;
}
export function drawMeadow(c, dt) {
  const s = season();
  // gräs över hela skärmen
  blit(c, patchCanvas('bg', 'x', V.W, V.H, false, s), 0, 0);
  const x = V.cx + 2, w = V.cw - 4;
  let y = V.top + 2;
  panel(c, x, y, w, 30, 'wood');
  iconButton(c, x + 4, y + 3, 'back', () => goHive(), { size: 22 });
  text(c, L(['The meadow', 'Ängen']), x + 32, y + 5, { color: PAL.cream, outline: PAL.tr4 });
  const sa = L(['Send all', 'Skicka alla']), sw = Math.min(Math.floor(w / 2) - 10, Math.max(58, textW(sa) + 12));
  text(c, fit(L(['{0} home · {1} out', '{0} hemma · {1} ute'], home(), out()), w - sw - 66), x + 32, y + 16, { color: PAL.g1 });
  button(c, x + w - sw - 4, y + 5, sw, 20, sa, () => { const n = sendAll(); if (n) { play('bi_ut'); G.st8('skicka_alla'); } }, { kind: home() ? 'honey' : 'dark' });
  if (!G.guide) iconButton(c, x + w - sw - 26, y + 7, 'star', () => { G.show('album'); G.st8('album_oppnat'); }, { size: 16, dot: !!wild });
  if (G.guide === 5) guideArrow(c, x + 15, y + 32 + 40, L(['Bees fly by themselves now. Tap back to the hive.', 'Nu flyger bina själva. Tryck tillbaka till kupan.']), { x: x + 1, y: y, w: 28, h: 28 });
  y += 34;
  // zonerna
  const zw = Math.floor((w - 6) / 4);
  ZONES.forEach((z, i) => {
    const open = zoneOpen(z.id), on = zoneSel === i, d = hit(x + 2 + i * zw, y, zw - 2, 20, () => { zoneSel = i; play('blomma', 0.5); });
    plate(c, x + 2 + i * zw, y, zw - 2, 20, on ? { e: '#26421e', f: PAL.gr3, l: PAL.gr1, m: PAL.gr5 } : { e: PAL.bk5, f: PAL.tr2, l: PAL.tr1, m: PAL.tr3 }, d);
    let nm = L(z.tab); while (nm.length > 3 && textW(nm) > zw - 6) nm = nm.slice(0, -1);
    text(c, nm, x + 2 + i * zw + (zw - 2) / 2, y + 5 + (d ? 2 : 0), { align: 'c', color: open ? PAL.cream : PAL.tr0, outline: on ? '#26421e' : PAL.tr4 });
    if (!open) miniLock(c, x + i * zw + zw - 9, y - 3);
    else if (eventNow()?.zone === z.id && !on) dot(c, x + i * zw + zw - 9, y - 3);   // s6: evenemangets äng
  });
  y += 24;
  const z = ZONES[zoneSel], open = zoneOpen(z.id);
  const ch = Math.floor((V.H - V.bot - y - 6) / 3) - 4;
  z.patches.forEach((p, i) => patchCard(c, p, x, y + i * (ch + 4), w, Math.min(96, ch), open, s));
  if (!open) {
    const by = y + 20;
    panel(c, x + 12, by, w - 24, z.key ? 78 : 50, 'paper');
    icon(c, 'lock', x + 20, by + 8);
    para(c, L(['Opens in year {0} – get through a winter to reach it.', 'Öppnas år {0} – klara en vinter för att nå dit.'], z.year), x + 40, by + 8, w - 64, { color: PAL.bk4 });
    if (z.key) button(c, x + 20, by + 48, w - 40, 22, `${productName('heath')} · ${priceText('heath')}`, () => openShop('heath', L(['The heath blooms in autumn, when everything else has faded.', 'Ljungen blommar på hösten, när allt annat har blommat ut.'])), { kind: 'honey', icon: 'key' });
  }
  drawEvent(c, x, V.top + 60, w, V.H - V.bot - V.top - 60);
  drawWildOn(c, x, V.top + 60, w);
  drawFx(c, dt);
}
// litet hänglås (7×8) som märke i flikens hörn
function miniLock(c, x, y) {
  rect(c, x + 1, y, 5, 1, PAL.bk5); rect(c, x, y + 1, 1, 3, PAL.bk5); rect(c, x + 6, y + 1, 1, 3, PAL.bk5); rect(c, x + 1, y + 1, 1, 2, PAL.pp3); rect(c, x + 5, y + 1, 1, 2, PAL.pp3);
  rect(c, x, y + 3, 7, 5, PAL.bk5); rect(c, x + 1, y + 4, 5, 3, PAL.g3); rect(c, x + 1, y + 4, 5, 1, PAL.g1); rect(c, x + 3, y + 5, 1, 2, PAL.bk5);
}
function patchCard(c, p, x, y, w, h, open, s) {
  const bloom = blooming(p.id), today = dailyFlower() === p.id, a = S.assign[p.id] | 0;
  panel(c, x, y, w, h, 'wood');
  const ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 30;
  blit(c, patchCanvas(p.id, p.flower, iw, ih, !bloom, s), ix, iy);
  c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
  drawFlowers(c, p.id, p.flower, ix, iy, iw, ih, !bloom, G.t);
  // a6: bina flyger från blomma till blomma och sitter still en stund på varje (förr gled de i sidled)
  if (bloom) {
    const sp = flowerSpots(p.id, ix, iy, iw, ih);
    for (let i = 0; i < Math.min(6, a); i++) {
      const ph = G.t / 2.6 + i * 0.41, seg = Math.floor(ph), u = ph - seg;
      const A0 = sp[(seg * 5 + i * 3) % sp.length], B0 = sp[((seg + 1) * 5 + i * 3) % sp.length];
      if (u < 0.6) drawBee(c, A0.x, A0.y - 3, 0.3 + i, B0.x < A0.x);   // sitter: vingarna stilla
      else { const v = (u - 0.6) / 0.4, e = v * v * (3 - 2 * v); drawBee(c, Math.round(A0.x + (B0.x - A0.x) * e), Math.round(A0.y - 3 + (B0.y - A0.y) * e - Math.sin(v * Math.PI) * 6), G.t * 2 + i, B0.x < A0.x); }
    }
  }
  c.restore();
  if (!open) { rect(c, ix, iy, iw, ih, 'rgba(42,28,30,0.45)'); return; }
  // rad under bilden
  const ty = y + h - 25;
  text(c, L(p.name), x + 6, ty, { color: PAL.cream, outline: PAL.tr4 });
  if (today) { const tw = textW(L(['Today ×2', 'I dag ×2'])) + 6; rect(c, ix + iw - tw - 2, iy + 2, tw, 11, PAL.r2); text(c, L(['Today ×2', 'I dag ×2']), ix + iw - tw + 1, iy + 3, { color: PAL.cream }); }
  // s6: evenemangets märke (guld) med dagar kvar
  const evt = eventNow(); if (evt?.patch === p.id) {
    const kvar = Math.max(1, Math.round((new Date(evt.to + 'T23:59:59') - Date.now()) / 864e5)), et = fit(`${L(evt.name)} ×2 · ${L(['{0} d left', '{0} d kvar'], kvar)}`, iw - (today ? 70 : 8)), tw = textW(et) + 6;
    rect(c, ix + 2, iy + 2, tw, 11, PAL.g5); rect(c, ix + 2, iy + 2, tw, 1, PAL.g3); text(c, et, ix + 5, iy + 3, { color: PAL.cream });
  }
  if (!bloom) { text(c, L(['Blooms in {0}', 'Blommar på {0}'], p.bloom.map((b) => L(SEASONS[b]).toLowerCase()).join('/')), x + 6, ty + 11, { color: PAL.tr0 }); return; }
  const l = load(p.id), T = tripTime(p.id);
  text(c, L(['+{0} honey · {1}s', '+{0} honung · {1} s'], fmt(Math.max(1, a) * l.n), Math.round(T)), x + 6, ty + 11, { color: PAL.g1 });
  // − antal +
  const bx = x + w - 78;
  iconButton(c, bx, ty - 2, 'minus', () => { if (assign(p.id, -1)) play('klick'); }, { size: 22, kind: a ? 'wood' : 'dark' });
  text(c, `${a}/${p.slots}`, bx + 39, ty + 5, { align: 'c', color: PAL.cream, outline: PAL.tr4 });
  iconButton(c, bx + 56, ty - 2, 'plus', () => { if (assign(p.id, 1)) { play('bi_ut', 0.6); if (G.guide === 4) G.guideNext(5); if (!S.seen.flygtur) { S.seen.flygtur = 1; persist(); G.st8('forsta_flygtur'); } } else say1(home() ? L(['This meadow is full.', 'Den här ängen är full.']) : L(['No bees at home. The nursery raises more.', 'Inga bin hemma. Barnkammaren föder fler.'])); }, { size: 22, kind: home() ? 'leaf' : 'dark' });
  if (a) { const f = (S.trips[p.id] || 0) / T; rect(c, ix, iy + ih - 3, iw, 3, PAL.bk5); rect(c, ix, iy + ih - 3, Math.round(iw * f), 3, PAL.g2); }
  if (G.guide === 4 && p.id === 'dandelion') guideArrow(c, bx + 67, ty - 4, L(['Tap + to send bees to the dandelions.', 'Tryck på + för att skicka bin till maskrosorna.']), { x: Math.round(bx + 56) - 3, y: Math.round(ty - 2) - 3, w: 28, h: 28 });
}
export function goHive() { G.go('hive'); play('klick'); ambience('amb_surr'); if (G.guide === 5) G.guideNext(6); }

// ======================================================================================================
// rutorna
// ======================================================================================================
const M = {};
export function drawModal(c) { (M[G.modal] || (() => G.close()))(c, G.mdata || {}); }

// --- bygga: välj celltyp (q, r = vald plats, annars närmast drottningen) ---
// vad en ny cell ger, med spelarens egna siffror (rapporten 18 dec, u4): [ikon, nu, efter]
function buildGain(k) {
  const C = CELLS[k], cap = C.cap, now = caps();
  if (!cap) return null;
  const r = Object.keys(cap)[0], key = r === 'bees' ? 'bee' : r;
  return [key, Math.floor(now[r]), Math.floor(now[r] + cap[r])];
}
M.build = (c, d) => {
  const list = BUILD_ORDER, dw = Math.min(230, V.cw - 8) - 16 - 34;
  const lines = Object.fromEntries(list.map((k) => [k, typeOpen(k) ? wrap(L(CELLS[k].what), dw).slice(0, 3) : ['']]));
  const rowHs = list.map((k) => Math.max(30, 18 + lines[k].length * LINE));
  const r = modal(c, 230, 40 + rowHs.reduce((a, b) => a + b, 0) + 12, L(['Build a cell', 'Bygg en cell']), () => { sel = null; G.close(); }, 'wax');
  const cost = nextCost(), can = S.res.wax >= cost, sl = slots();
  icon8(c, 'wax', r.x, r.y + 1); text(c, L(['Cost: {0} wax · you have {1}', 'Kostar {0} vax · du har {1}'], cost, Math.floor(S.res.wax)), r.x + 11, r.y + 1, { color: can ? PAL.bk4 : PAL.r2 });
  if (!sl.length) para(c, L(['No room left this year. The hive can grow wider after the winter.', 'Ingen plats kvar i år. Kupan kan växa ut efter vintern.']), r.x, r.y + 12, r.w, { color: PAL.r2 });
  let y = r.y + 14;
  for (const k of list) {
    const C = CELLS[k], open = typeOpen(k), rowH = rowHs[list.indexOf(k)];
    const dd = hit(r.x, y, r.w, rowH - 3, () => {
      if (!open) { if (C.zone != null) { G.close(); openShop('heath'); } else say1(L(['Opens in year {0}.', 'Öppnas år {0}.'], C.from)); return; }
      if (!sl.length) return;
      if (!can) { say1(L(['Not enough wax. Wax workshops make wax from honey.', 'Inte tillräckligt med vax. Vaxverkstäder gör vax av honung.']), 'bad'); return; }
      const p = d.q != null ? { q: d.q, r: d.r } : sl.sort((a, b) => dist(a, CENTER) - dist(b, CENTER))[0];
      if (build(p.q, p.r, k)) { play('bygg'); sel = null; G.close(); G.st8('bygg_' + k); if (cellCount() === 4) G.st8('forsta_cell'); if (G.guide === 2 && k === 'VA') { G.guideWait = G.t + BUILD_TIME + 0.4; G.guideNext(3); } }
    });
    plate(c, r.x, y, r.w, rowH - 3, open ? { e: PAL.ppEdge, f: PAL.pp1, l: PAL.pp0, m: PAL.pp3 } : { e: PAL.bk5, f: PAL.bk3, l: PAL.bk2, m: PAL.bk4 }, dd);
    const o = dd ? 2 : 0;
    blit(c, cellIcon(k, 1, combSkin()), r.x + 3, y + Math.round((rowH - 3 - 22) / 2) + o);
    // namn och antal, och till höger vad bygget ger med spelarens siffror
    const g = open ? buildGain(k) : null, gs = g ? `${fmt(g[1])}→${fmt(g[2])}` : '';
    const gw = g ? textW(gs) + 11 : open ? 0 : 20;
    const nm = L(C.name), cnt = open ? L(['{0} built', '{0} st'], typeCount(k, false)) : '';
    text(c, fit(nm, r.w - 34 - gw), r.x + 28, y + 3 + o, { color: open ? PAL.bk5 : PAL.pp3 });
    if (cnt && textW(nm) + textW(cnt) + 8 <= r.w - 34 - gw) text(c, cnt, r.x + 30 + textW(nm) + 4, y + 3 + o, { color: PAL.tr3 });
    if (g) { icon8(c, g[0], r.x + r.w - gw - 3, y + 3 + o); text(c, gs, r.x + r.w - 4, y + 3 + o, { align: 'r', color: PAL.gr5 }); }
    // hela beskrivningen på två rader (förr kapad med … efter första raden)
    if (open) {
      const ln = wrap(L(C.what), r.w - 34);
      if (ln.length > 3) ln[2] = fit(ln.slice(2).join(' '), r.w - 34);
      ln.slice(0, 3).forEach((l, i) => text(c, l, r.x + 28, y + 14 + i * LINE + o, { color: k === 'VA' && i === 0 ? PAL.r2 : PAL.tr3 }));
    } else text(c, C.zone != null ? L(['Heather Heath', 'Ljungheden']) : L(['Year {0}', 'År {0}'], C.from), r.x + 28, y + 14 + o, { color: PAL.pp4 });
    if (!open) icon(c, 'lock', r.x + r.w - 20, y + 5);
    if (d.k === k && open && Math.floor(G.t * 3) % 2) { rect(c, r.x - 2, y - 2, r.w + 4, 1, PAL.g1); rect(c, r.x - 2, y + rowH - 2, r.w + 4, 1, PAL.g1); rect(c, r.x - 2, y - 2, 1, rowH, PAL.g1); rect(c, r.x + r.w + 1, y - 2, 1, rowH, PAL.g1); }
    if (G.guide === 2 && k === 'VA') guideArrow(c, r.x + r.w / 2, y, L(['The wax workshop makes wax to build with.', 'Vaxverkstaden gör vax att bygga med.']) + ' ' + L(['Tap {0}.', 'Tryck på {0}.'], L(C.name)), { x: r.x, y, w: r.w, h: rowH - 3 });
    y += rowH;
  }
};
// --- en cell: vad den gör, förstärk, vaxverkstaden av/på, riv ---
M.cell = (c, d) => {
  const cell = cellAt(d.q, d.r); if (!cell) { G.close(); return; }
  const C = CELLS[cell.k];
  const r = modal(c, 220, cell.k === 'DR' ? 200 : 160, L(C.name), () => { sel = null; G.close(); }, 'paper');
  blit(c, cellIcon(cell.k, cell.lvl, combSkin()), r.x, r.y);
  let y = r.y;
  text(c, cell.b < BUILD_TIME ? L(['Being built …', 'Byggs …']) : L(['Level {0}/3', 'Nivå {0}/3'], cell.lvl), r.x + 26, y + 2, { color: PAL.tr3 });
  y += para(c, L(C.what), r.x + 26, y + 13, r.w - 26, { color: PAL.bk4 }) * LINE + 16;
  if (cell.k === 'DR') {
    const ab = Object.entries(S.abil);
    text(c, L(['The queen\'s gifts', 'Drottningens gåvor']), r.x, y, { color: PAL.tr3 }); y += 12;
    if (!ab.length) y += para(c, L(['Get through a winter and the queen learns something new.', 'Klara en vinter så lär sig drottningen något nytt.']), r.x, y, r.w, { color: PAL.pp4 }) * LINE;
    for (const [k, n] of ab) { icon(c, ABILITIES[k].icon, r.x, y - 4); text(c, `${L(ABILITIES[k].name)}${n > 1 ? ' ×' + n : ''}`, r.x + 18, y, { color: PAL.bk4 }); y += 14; }
    text(c, L(['Hive: {0} · {1} cells', 'Kupan: {0} · {1} celler'], L(LEVELS[level()].name), cellCount()), r.x, r.y + r.h - 12, { color: PAL.tr3 });
    return;
  }
  if (cell.k === 'VA') { button(c, r.x, y, r.w, 20, S.waxOn ? L(['Wax making: on', 'Vaxtillverkning: på']) : L(['Wax making: paused', 'Vaxtillverkning: pausad']), () => { S.waxOn = !S.waxOn; persist(); }, { kind: S.waxOn ? 'leaf' : 'dark', icon: 'wax' }); y += 24; }
  if (cell.b >= BUILD_TIME && cell.lvl < 3) {
    const cost = upCost(cell), can = S.res.wax >= cost;
    button(c, r.x, r.y + r.h - 46, r.w, 22, L(['Strengthen (+{1}%) · {0} wax', 'Förstärk (+{1} %) · {0} vax'], cost, cell.lvl === 1 ? 75 : 43), () => { if (upgrade(d.q, d.r)) { play('uppgradera'); G.combDirty = true; G.st8('forstark'); } else say1(L(['Not enough wax.', 'Inte tillräckligt med vax.']), 'bad'); }, { kind: can ? 'honey' : 'dark', icon: 'up', onDisabled: null });
  }
  button(c, r.x, r.y + r.h - 20, r.w, 18, L(['Remove cell', 'Riv cellen']), () => { if (G.rivAsk !== Math.floor(G.t / 6)) { G.rivAsk = Math.floor(G.t / 6); say1(L(['Tap again to remove it. You get some wax back.', 'Tryck igen för att riva. Du får tillbaka lite vax.'])); return; } if (demolish(d.q, d.r)) { play('fel'); sel = null; G.close(); } else say1(L(['Other cells hang from this one.', 'Andra celler hänger i den här.']), 'bad'); }, { kind: 'paper', icon: 'trash' });
};
// --- vintermålet förklarat ---
M.goal = (c) => {
  const r = modal(c, 220, 170, L(['The winter goal', 'Vintermålet']), G.close, 'paper');
  const need = winterNeed(), cap = caps().honey, daysLeft = Math.ceil((yearLen() - S.yt) / DAY_S);
  let y = r.y;
  y += para(c, L(['When autumn ends, the colony eats {0} honey to get through the winter. Fill the stores and build more honey stores if they are too small.', 'När hösten tar slut äter samhället {0} honung för att klara vintern. Fyll förrådet och bygg fler honungsförråd om det är för litet.'], fmt(need)), r.x, y, r.w, { color: PAL.bk4 }) * LINE + 6;
  text(c, L(['Stores hold: {0}', 'Förrådet rymmer: {0}'], fmt(cap)), r.x, y, { color: cap < need ? PAL.r2 : PAL.tr3 }); y += 12;
  text(c, yearEnd() ? L(['Winter is at the door.', 'Vintern står för dörren.']) : L(['Days left of the year: {0}', 'Dagar kvar av året: {0}'], daysLeft), r.x, y, { color: PAL.tr3 }); y += 12;
  para(c, L(['A missed winter is never the end: you wake to a smaller spring and try again.', 'En missad vinter är aldrig slutet: du vaknar till en mindre vår och försöker igen.']), r.x, y + 4, r.w, { color: PAL.pp4 });
};
// --- vintern ---
// a4: snötyngda granar, en storm som tätnar efter trycket och sedan (om kupan klarade sig) vårsol och snösmältning
const SKY = ['#9cb4cc', '#a9c3d6', '#b6d2e0', '#c4e0ea', '#d2eef2'];
function spruce(c, x, y, h, snowy) {
  const g = ['#2f4a34', '#3c5e3f', '#4f7a4c'];
  rect(c, x - 1, y + h - 4, 3, 5, PAL.bk3);
  for (let i = 0; i < 4; i++) {
    const ty = y + i * Math.round(h / 5), w = 4 + i * 3;
    rect(c, x - w, ty + 3, w * 2 + 1, 4, g[0]); rect(c, x - w + 1, ty + 3, w, 3, g[1]); rect(c, x - w + 2, ty + 3, 2, 1, g[2]);
    if (snowy) { rect(c, x - w + 1, ty + 2, w * 2 - 1, 2, PAL.snow); rect(c, x - w + 2, ty + 2, w - 1, 1, PAL.cream); }
  }
  rect(c, x, y, 1, 3, g[0]);
  if (snowy) rect(c, x, y - 1, 1, 2, PAL.snow);
}
function winterScene(c, x, y, w, h, d) {
  const since = d.res ? G.t - (d.t0 || 0) : -1;
  const spring = d.res?.ok && since > 0.9 ? Math.min(4, Math.floor((since - 0.9) / 0.15)) : 0;   // 0–4 steg mot våren
  rect(c, x, y, w, h, SKY[spring]);
  if (spring >= 2) { rect(c, x + w - 26, y + 6, 12, 12, PAL.g1); rect(c, x + w - 24, y + 8, 8, 8, PAL.cream); }   // vårsolen
  const ground = Math.max(4, 14 - spring * 3);
  rect(c, x, y + h - ground, w, ground, PAL.snow);
  if (spring) rect(c, x, y + h - ground - 2, w, 2, spring >= 3 ? PAL.gr1 : '#d8e4ec');
  for (let i = 0; i < 6; i++) spruce(c, x + 14 + i * Math.floor((w - 28) / 5), y + 20 + (i % 2) * 6, 34 - (i % 2) * 6, spring < 3);
  if (spring >= 4) for (let i = 0; i < 7; i++) rect(c, x + 8 + i * 27, y + h - ground - 3, 2, 2, i % 2 ? PAL.r1 : PAL.g1);   // knoppar
  // stormen: tätare och snabbare den första sekunden efter trycket
  const storm = since >= 0 && since < 0.9 ? 90 : d.res?.ok ? Math.max(0, 30 - spring * 10) : 40;
  if (storm) snow(c, x, y, w, h, G.t * (since >= 0 && since < 0.9 ? 2.2 : 1), storm);
}
M.winter = (c, d) => {
  const r = modal(c, 228, 200, L(['Winter', 'Vintern']), d.res ? null : G.close, 'snow');
  winterScene(c, r.x, r.y, r.w, 70, d);
  const need = winterNeed();
  let y = r.y + 76;
  if (!d.res) {
    const ok = S.res.honey >= need;
    para(c, ok ? L(['The stores hold {0} honey and the winter needs {1}. The colony huddles together around the queen.', 'Förrådet har {0} honung och vintern kräver {1}. Samhället kryper ihop kring drottningen.'], fmt(S.res.honey), fmt(need)) : L(['The stores hold {0} honey but the winter needs {1}. Some bees will not make it – but the hive lives on.', 'Förrådet har {0} honung men vintern kräver {1}. Några bin klarar sig inte – men kupan lever vidare.'], fmt(S.res.honey), fmt(need)), r.x, y, r.w, { color: PAL.b3 });
    // p2: räcker inte honungen men förrådet rymmer målet, erbjud nektarn innan man går in i vintern
    if (!ok && caps().honey >= need) {
      if (!d.nv) { d.nv = 1; G.st8('erbjudande_visat'); G.st8('erbjudande_visat:nectar_vinter'); }
      button(c, r.x, r.y + r.h - 50, r.w, 22, L(['Fill the stores: {0}', 'Fyll förrådet: {0}'], priceText('nectar')), () => kopNu('nectar', () => say1(L(['The stores are full!', 'Förrådet är fullt!']), 'good')), { kind: 'honey', icon: 'drop' });
    }
    button(c, r.x, r.y + r.h - 24, r.w, 22, L(['Go into winter', 'Gå in i vintern']), () => { if (d.res) { G.st8('vinter_dubbeltryck'); return; } play('storm'); d.res = winter(); d.t0 = G.t; G.combDirty = true; G.onWinter?.(d.res); }, { kind: ok ? 'leaf' : 'red', icon: 'snow' });
    return;
  }
  const res = d.res; // resultatknappen tar inte emot tryck de första 0,6 s, så ett dubbeltryck inte hoppar över resultatet
  if (res.ok) {
    text(c, L(['The hive made it!', 'Kupan klarade vintern!']), r.x + r.w / 2, y, { align: 'c', color: PAL.gr5, scale: 1 }); y += 13;
    y += para(c, L(['Year {0} begins. The queen has learned something new.', 'År {0} börjar. Drottningen har lärt sig något nytt.'], S.year), r.x, y, r.w, { color: PAL.b3, align: 'c' }) * LINE + 2;
    if (res.zone) para(c, L(['New meadow: {0}!', 'Ny äng: {0}!'], L(ZONES.find((z) => z.id === res.zone).name)), r.x, y, r.w, { color: PAL.r2, align: 'c' });
    button(c, r.x, r.y + r.h - 24, r.w, 22, L(['Choose the queen\'s gift', 'Välj drottningens gåva']), () => { if (G.t - (d.t0 || 0) < 0.6) return; G.close(); G.show('ability'); }, { kind: 'honey', icon: 'crown' });
  } else {
    text(c, L(['A smaller spring', 'En mindre vår']), r.x + r.w / 2, y, { align: 'c', color: PAL.b3 }); y += 13;
    para(c, L(['{0} bees were lost in the cold. Year {1} starts again – build more honey stores this time.', '{0} bin gick förlorade i kylan. År {1} börjar om – bygg fler honungsförråd den här gången.'], res.lost, S.year), r.x, y, r.w, { color: PAL.b3, align: 'c' });
    button(c, r.x, r.y + r.h - 24, r.w, 22, L(['Welcome the spring', 'Välkomna våren']), () => { if (G.t - (d.t0 || 0) < 0.6) return; G.close(); G.onSpring?.(); }, { kind: 'leaf', icon: 'spring' });
  }
};
// --- drottningens gåva: välj en av två ---
M.ability = (c) => {
  const ch = S.abilChoice; if (!ch) { G.close(); return; }
  const r = modal(c, 224, 170, L(['The queen\'s gift', 'Drottningens gåva']), null, 'wax');
  drawBee(c, r.x + r.w / 2, r.y + 8, G.t, false, true);
  ch.forEach((k, i) => {
    const y = r.y + 22 + i * 58, A = ABILITIES[k];
    button(c, r.x, y, r.w, 52, '', () => { chooseAbility(k); play('las_upp'); G.close(); G.onSpring?.(); G.st8('formaga_' + k); }, { kind: 'paper' });
    icon(c, A.icon, r.x + 6, y + 6);
    text(c, L(A.name), r.x + 26, y + 8, { color: PAL.bk5 });
    para(c, L(A.what), r.x + 26, y + 20, r.w - 32, { color: PAL.tr3 });
  });
};
// --- välkommen tillbaka: vad bina gjorde medan du var borta ---
M.welcome = (c, d) => {
  const r = modal(c, 214, d.full ? 190 : 150, L(['Welcome back!', 'Välkommen tillbaka!']), G.close, 'wax');
  let y = r.y;
  const h = Math.floor(d.away / 3600), m = Math.floor((d.away % 3600) / 60);
  text(c, L(['You were away {0}', 'Du var borta {0}'], h ? `${h} h ${m} min` : `${m} min`), r.x, y, { color: PAL.tr3 }); y += 14;
  for (const [k, v, lab] of [['honey', d.honey, ['honey', 'honung']], ['pollen', d.pollen, ['pollen', 'pollen']], ['wax', d.wax, ['wax', 'vax']], ['bee', d.bees, ['new bees', 'nya bin']]]) {
    if (!v) continue; icon(c, k, r.x, y - 4); text(c, `${v > 0 ? '+' : ''}${fmt(v)} ${L(lab)}`, r.x + 20, y, { color: PAL.bk4 }); y += 15;
  }
  if (d.full) {
    para(c, L(['The stores filled up while you were away. A great honey store doubles them – for good.', 'Förrådet blev fullt medan du var borta. Ett stort honungsförråd fördubblar det – för alltid.']), r.x, r.y + r.h - 64, r.w, { color: PAL.r2 });
    button(c, r.x, r.y + r.h - 24, r.w, 22, productName('bigstore'), () => { G.close(); openShop('bigstore'); G.st8('erbjudande_visat'); G.st8('erbjudande_visat:bigstore'); }, { kind: 'honey', icon: 'jar' });
  } else button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Lovely', 'Härligt']), G.close, { kind: 'leaf' });
};
// --- belöningsruta ---
M.reward = (c, d) => {
  const r = modal(c, 200, 140, d.title || '', G.close, 'wax');
  for (let i = 0; i < 12; i++) { const a = G.t * 1.5 + i * 0.52, rr = 16 + (i % 3) * 5; rect(c, r.x + r.w / 2 + Math.cos(a) * rr, r.y + 22 + Math.sin(a) * rr * 0.6, 2, 2, i % 2 ? PAL.g3 : PAL.cream); }
  icon(c, d.icon || 'star', r.x + r.w / 2 - 8, r.y + 14);
  para(c, d.body || '', r.x, r.y + 44, r.w, { color: PAL.bk4, align: 'c' });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Lovely', 'Härligt']), G.close, { kind: 'leaf' });
};
// --- dagens gåva: sju kort ---
M.gift = (c) => {
  const r = modal(c, 228, 196, L(['Daily gift', 'Dagens gåva']), G.close, 'paper');
  const cw = Math.floor((r.w + 2) / 4), ready = giftReady(), cur = S.gift.i % 7;
  GIFTS.forEach((g, i) => {
    const x = r.x + (i % 4) * cw, y = r.y + Math.floor(i / 4) * 48, isCur = i === cur && ready, done = i < cur;
    panel(c, x, y, cw - 3, 44, g.big ? 'wax' : isCur ? 'leaf' : 'wood');
    text(c, L(['Day {0}', 'Dag {0}'], i + 1), x + (cw - 3) / 2, y + 3, { align: 'c', color: PAL.cream, outline: PAL.tr4 });
    const k = g.bees ? 'bee' : g.wax && !g.honey ? 'wax' : g.pollen ? 'pollen' : 'honey';
    icon(c, g.big ? 'gift' : k, x + (cw - 3) / 2 - 8, y + 13);
    text(c, `+${g.bees || g.honey || g.wax || g.pollen}`, x + (cw - 3) / 2, y + 31, { align: 'c', color: PAL.cream, outline: PAL.tr4 });
    if (done) icon(c, 'check', x + cw - 14, y - 3);
  });
  const sn = streakNow();
  icon(c, 'flame', r.x, r.y + 98);
  para(c, sn > 0 ? L(['{0} days in a row: +{1}% on gifts. A missed day only resets the bonus.', '{0} dagar i rad: +{1} % på gåvorna. En missad dag nollar bara bonusen.'], sn, Math.min(100, (sn) * 10)) : L(['Come back every day for a bonus. A missed day never takes what you have.', 'Kom tillbaka varje dag för en bonus. En missad dag tar aldrig det du har.']), r.x + 18, r.y + 100, r.w - 18, { color: PAL.tr3 });
  button(c, r.x, r.y + r.h - 24, r.w, 22, ready ? L(['Take today\'s gift', 'Ta dagens gåva']) : L(['Come back tomorrow', 'Kom tillbaka i morgon']), () => {
    const got = takeGift(); if (!got) return;
    play('gava'); G.st8('gava'); G.close();
    const parts = Object.entries(got.got).map(([k, v]) => `+${v} ${L({ honey: ['honey', 'honung'], pollen: ['pollen', 'pollen'], wax: ['wax', 'vax'], bees: ['bees', 'bin'] }[k])}`).join(', ');
    G.show('reward', { icon: 'gift', title: L(['Daily gift', 'Dagens gåva']), body: parts + (got.bonus ? ' ' + L(['(+{0}% streak bonus)', '(+{0} % svitbonus)'], got.bonus) : '') });
    if (got.streak.milestone) { play('streak'); G.show('reward', { icon: 'flame', title: L(['{0} days in a row!', '{0} dagar i rad!'], got.streak.milestone), body: L(['The whole hive is humming for you.', 'Hela kupan surrar för dig.']) }); G.st8('svit_' + got.streak.milestone); }
  }, { kind: ready ? 'leaf' : 'dark', disabled: !ready, icon: 'gift' });
};
// --- butiken ---
const productWhat = (k) => L(PRODUCTS[k].what);
// ett köp från vilken knapp som helst: samma svar och samma mätning överallt (rapporten 18 dec, u5 och p1)
let kopPagar = false;
async function kopNu(k, klar) {
  if (kopPagar) return; kopPagar = true;
  try {
    const res = await buy(k);
    if (res === 'ok') { play('kop'); G.combDirty = true; G.st8(`kop:${k}:d${S.days.length}`); klar?.(); }
    else if (res === 'web') say1(L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']));
    else if (res === 'pending') say1(L(['Waiting for approval.', 'Väntar på godkännande.']));
    else if (res === 'cancel') G.st8('kop_avbrutet:' + k);
    else if (res === 'error') say1(L(['Could not reach the App Store.', 'Kunde inte nå App Store.']), 'bad');
  } finally { kopPagar = false; }
}
const tack = (k) => { G.close(); G.show('reward', { icon: PRODUCTS[k].icon, title: productName(k), body: L(['Thank you! The bees are delighted.', 'Tack! Bina är förtjusta.']) }); };
M.shop = (c, d) => {
  const list = ORDER.filter((k) => k !== 'starter' || starterOn() || owns('starter'));
  const iw = Math.min(236, V.cw - 8) - 16;
  const cardH = (k) => 24 + wrap(productWhat(k), iw - 12).length * LINE + 28;
  const foot = wrap(L(['No ads, no loot boxes. Every season can be won for free. Purchases follow your Apple account.', 'Inga annonser, inga slumplådor. Varje säsong går att klara gratis. Köpen följer ditt Apple-konto.']), iw).length * LINE;
  const pitchH = d.pitch ? wrap(d.pitch, iw).length * LINE + 4 : 0;
  const listH = 6 + pitchH + list.reduce((a, k) => a + cardH(k) + 6, 0);
  const r = modal(c, 236, listH + 32 + foot + 10, L(['The hive shop', 'Kupans butik']), G.close, 'paper');
  const fixedH = 28 + foot + 4, boxH = r.h - fixedH;
  if (d.mark && !d.rolled) { d.rolled = true; let o = pitchH; for (const k of list) { if (k === d.mark) break; o += cardH(k) + 6; } scrollTo('shop', Math.max(0, o - 4)); G.st8('erbjudande_visat'); G.st8('erbjudande_visat:' + d.mark); }
  const off = scroll(c, 'shop', r.x - 2, r.y, r.w + 4, boxH, listH);
  let y = r.y - off + 6;
  if (d.pitch) y += para(c, d.pitch, r.x, y, r.w, { color: PAL.r2 }) * LINE + 4;
  for (const k of list) {
    const P = PRODUCTS[k], own = P.once && owns(k), h = cardH(k), mark = d.mark === k;
    panel(c, r.x, y, r.w - 4, h, k === 'tree' ? 'wax' : 'wood');
    if (mark && Math.floor(G.t * 2) % 2) { rect(c, r.x - 1, y - 1, r.w - 2, 1, PAL.r1); rect(c, r.x - 1, y + h, r.w - 2, 1, PAL.r1); }
    icon(c, P.icon, r.x + 5, y + 4);
    text(c, productName(k), r.x + 24, y + 7, { color: k === 'tree' ? PAL.bk5 : PAL.cream, outline: k === 'tree' ? null : PAL.tr4 });
    const badge = P.best ? L(['Best value', 'Bäst värde']) : P.popular ? L(['Most popular', 'Populärast']) : k === 'starter' ? L(['{0} h left', '{0} h kvar'], Math.max(0, Math.ceil((S.starterUntil - Date.now()) / 3600e3))) : null;
    if (badge && !own) { const bw = textW(badge) + 6; rect(c, r.x + r.w - bw - 6, y - 4, bw, 11, PAL.r2); text(c, badge, r.x + r.w - bw - 3, y - 3, { color: PAL.cream }); }
    para(c, productWhat(k), r.x + 6, y + 22, r.w - 16, { color: k === 'tree' ? PAL.tr3 : PAL.g1 });
    // prisknappen är 22 bildpunkter hög = 44 punkter (förr 17)
    button(c, r.x + r.w - 86, y + h - 26, 78, 22, own ? L(['✓ Yours', '✓ Din']) : priceText(k), () => { if (!own) kopNu(k, () => tack(k)); }, { kind: own ? 'dark' : 'leaf', disabled: own });
    y += h + 6;
  }
  endScroll(c);
  y = r.y + boxH + 4;
  button(c, r.x, y, r.w, 22, L(['Restore purchases', 'Återställ köp']), async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : n > 0 ? L(['Purchases restored.', 'Köpen är återställda.']) : L(['Nothing to restore.', 'Inget att återställa.'])); }, { kind: 'paper' });
  para(c, L(['No ads, no loot boxes. Every season can be won for free. Purchases follow your Apple account.', 'Inga annonser, inga slumplådor. Varje säsong går att klara gratis. Köpen följer ditt Apple-konto.']), r.x, y + 26, r.w, { color: PAL.pp4 });
};
// albumet: de fyra vilda sorterna
M.album = (c) => {
  const r = modal(c, 226, 250, L(['Bee album', 'Bialbum']), G.close, 'paper');
  let y = r.y + para(c, L(['Wild bees visit the meadow now and then. Each one you befriend gives +3% nectar.', 'Vilda bin hälsar på ängen ibland. Varje bi du blir vän med ger +3 % nektar.']), r.x, r.y, r.w, { color: PAL.tr3 }) * LINE + 4;
  for (const k of Object.keys(WILD)) {
    const own = !!S.album?.[k];
    panel(c, r.x, y, r.w - 2, 40, own ? 'wax' : 'wood');
    if (own) drawWild(c, k, r.x + 18, y + 18, 0.2); else { rect(c, r.x + 8, y + 10, 20, 20, PAL.tr3); text(c, '?', r.x + 18, y + 16, { align: 'c', color: PAL.tr0 }); }
    text(c, own ? L(WILD[k].name) : '???', r.x + 36, y + 5, { color: own ? PAL.bk5 : PAL.cream, outline: own ? null : PAL.tr4 });
    para(c, own ? L(WILD[k].what) : L(['Not seen yet.', 'Inte sett än.']), r.x + 36, y + 16, r.w - 44, { color: own ? PAL.tr3 : PAL.tr0 });
    y += 44;
  }
};
// --- s1: dagens uppdrag ---
M.quests = (c) => {
  const Q = quests(), r = modal(c, 228, 232, L(['Today\'s tasks', 'Dagens uppdrag']), G.close, 'paper');
  let y = r.y;
  y += para(c, L(['Three new tasks every day. Finish all three for the chest.', 'Tre nya uppdrag varje dag. Klara alla tre för kistan.']), r.x, y, r.w, { color: PAL.tr3 }) * LINE + 4;
  Q.list.forEach((q, i) => {
    const D = QUESTS[q.k], done = q.n >= q.goal;
    panel(c, r.x, y, r.w - 2, 40, q.got ? 'paper' : 'wood');
    icon(c, D.icon, r.x + 4, y + 4);
    text(c, fit(L(D.name, fmt(q.goal)), r.w - 30), r.x + 23, y + 5, { color: q.got ? PAL.tr3 : PAL.cream, outline: q.got ? null : PAL.tr4 });
    const bw = r.w - 98; rect(c, r.x + 23, y + 18, bw, 6, PAL.bk4); rect(c, r.x + 24, y + 19, Math.round((bw - 2) * q.n / q.goal), 4, done ? PAL.gr1 : PAL.g3);
    text(c, `${fmt(q.n)}/${fmt(q.goal)}`, r.x + 23, y + 27, { color: q.got ? PAL.tr3 : PAL.g1 });
    const [rk, rv] = Object.entries(q.rew)[0];
    if (q.got) text(c, L(['✓ Done', '✓ Klart']), r.x + r.w - 8, y + 22, { align: 'r', color: PAL.gr5 });
    else button(c, r.x + r.w - 70, y + 15, 64, 22, `+${fmt(rv)}`, () => { if (questClaim(i)) { play('gava'); say1(L(['Task done!', 'Uppdraget klart!']), 'good'); G.st8('uppdrag_' + q.k); } }, { kind: done ? 'leaf' : 'dark', disabled: !done, icon: rk === 'wax' ? 'wax' : rk });
    y += 44;
  });
  const all = Q.list.every((q) => q.got);
  button(c, r.x, r.y + r.h - 24, r.w, 22, Q.chest ? L(['Chest opened – new tasks tomorrow', 'Kistan öppnad – nya uppdrag i morgon']) : L(['Open the chest: +1 bee and wax', 'Öppna kistan: +1 bi och vax']), () => { const g = chestClaim(); if (g) { play('kop'); say1(L(['+1 bee and +{0} wax', '+1 bi och +{0} vax'], g.wax), 'good'); G.st8('uppdrag_kista'); } }, { kind: Q.chest ? 'dark' : all ? 'honey' : 'dark', disabled: Q.chest || !all, icon: 'jar' });
};
// --- vänner: kod, knappsats, lista med kupor och svärmbin ---
const fr = { t: -99, list: null, code: '' };
function miniHive(c, code, x, y) {
  // kompisens kupa: «43DR1» per cell → små hexrutor 5×4
  const re = /(\d)(\d)([A-Z]{2})(\d)/g; let m;
  const col = { DR: PAL.r2, HO: PAL.g3, PO: PAL.r1, BA: PAL.pp0, VA: PAL.g1, PR: PAL.tr3, KG: PAL.cream, LJ: PAL.l2 };
  while ((m = re.exec(code || ''))) { const q = +m[1], r = +m[2], px = x + q * 4, py = y + r * 4 + (q & 1) * 2; rect(c, px, py, 4, 4, PAL.g4); rect(c, px + 1, py + 1, 2, 2, col[m[3]] || PAL.g2); }
}
M.friends = (c) => {
  if (G.t - fr.t > 20 || !fr.list) { fr.t = G.t; vanner.lista().then((l) => { fr.list = l; }).catch(() => {}); if (!fr.list) fr.list = vanner.cachad() || { vanner: [] }; }
  const r = modal(c, 232, 356, L(['Friends', 'Vänner']), () => { fr.code = ''; G.close(); }, 'paper');
  const kod = vanner.kod();
  text(c, L(['Your code: {0}', 'Din kod: {0}'], kod ? kod.slice(0, 3) + ' ' + kod.slice(3) : '…'), r.x, r.y + 2, { color: PAL.bk5 });
  // smeknamnet och en knapp med text (förr bara en ikon med fyra rutor)
  const nb = L(['New name', 'Nytt namn']), nbw = textW(nb) + 14;
  const gc = gcFinns();   // s7: topplistorna i Game Center (bara i appen)
  text(c, fit(nick(), r.w - nbw - (gc ? 30 : 6)), r.x, r.y + 14, { color: PAL.tr3 });
  button(c, r.x + r.w - nbw, r.y + 8, nbw, 22, nb, () => { rollNick(); fr.t = -99; }, { kind: 'paper' });
  if (gc) iconButton(c, r.x + r.w - nbw - 25, r.y + 8, 'crown', async () => { G.st8('gamecenter_oppnad'); const v = await gcVisa(); if (v === 'utloggad') say1(L(['Sign in to Game Center in Settings to see the leaderboards.', 'Logga in i Game Center under Inställningar för att se topplistorna.'])); }, { size: 22 });
  button(c, r.x, r.y + 34, r.w, 22, L(['Invite a friend', 'Bjud in en vän']), () => G.invite?.(), { kind: 'leaf', icon: 'share' });
  let y = r.y + 62;
  rect(c, r.x, y, r.w, 16, PAL.bk4); rect(c, r.x + 1, y + 1, r.w - 2, 14, PAL.pp0); text(c, fr.code.padEnd(6, '·'), r.x + r.w / 2, y + 4, { align: 'c', color: PAL.bk5 });
  y += 19;
  // knappsatsen: fem siffror per rad, 22 bildpunkter höga (44 punkter), sist sudda och «Lägg till» i text
  const kw = Math.floor((r.w + 2) / 5);
  const addFriend = async () => { const res = await vanner.laggTill(fr.code); say1(res.ok ? L(['Friend added!', 'Vän tillagd!']) : res.fel === 'egen' ? L(['That is your own code.', 'Det är din egen kod.']) : res.fel === 'nat' ? L(['No connection right now.', 'Ingen kontakt just nu.']) : L(['No one has that code.', 'Ingen har den koden.']), res.ok ? 'good' : 'bad'); if (res.ok) { fr.code = ''; fr.t = -99; G.st8('van_tillagd'); } };
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].forEach((ch, i) => {
    button(c, r.x + (i % 5) * kw, y + Math.floor(i / 5) * 24, kw - 2, 22, ch, () => { if (fr.code.length < 6) fr.code += ch; }, { kind: 'wood' });
  });
  y += 48;
  button(c, r.x, y, kw - 2, 22, '<', () => { fr.code = fr.code.slice(0, -1); }, { kind: 'wood' });
  button(c, r.x + kw, y, r.w - kw, 22, L(['Add friend', 'Lägg till vän']), addFriend, { kind: fr.code.length === 6 ? 'leaf' : 'dark', icon: 'plus' });
  y += 28;
  // svärmbin som väntar
  const gav = fr.list?.gavor | 0;
  if (gav > 0) { button(c, r.x, y, r.w, 26, L(['{0} swarm bees arrived – take them!', '{0} svärmbin har kommit – ta emot!'], gav), async () => { const j = await vanner.taSvarm?.(); if (j?.ok && j.n) { S.res.pollen += 30 * j.n; S.bees += j.n; persist(); play('gava'); say1(L(['+{0} bees and +{1} pollen', '+{0} bin och +{1} pollen'], j.n, 30 * j.n), 'good'); fr.t = -99; if (fr.list) fr.list.gavor = 0; } }, { kind: 'honey', icon: 'bee' }); y += 30; }
  // s4: veckans honungstävling – vännernas honung den här veckan, kronan till den som leder
  const vk = weekHoney().k, mine = Math.floor(weekHoney().h), list = (fr.list?.vanner || []).slice().sort((a, b) => (b.vk === vk ? b.vh : 0) - (a.vk === vk ? a.vh : 0));
  if (list.length) {
    const top = Math.max(mine, ...list.map((f) => (f.vk === vk ? f.vh : 0))), place = 1 + list.filter((f) => f.vk === vk && f.vh > mine).length;
    text(c, fit(L(['This week: {0} honey · place {1}/{2}', 'Veckan: {0} honung · plats {1}/{2}'], fmt(mine), place, list.length + 1), r.w - 18), r.x, y, { color: PAL.bk5 });
    if (mine > 0 && mine >= top) icon(c, 'crown', r.x + r.w - 16, y - 4);
    y += 13;
  }
  if (!list.length) para(c, L(['No friends yet. Share your code – you can see each other\'s hives and send swarm bees with pollen.', 'Inga vänner än. Dela din kod – ni ser varandras kupor och kan skicka svärmbin med pollen.']), r.x, y, r.w, { color: PAL.tr3 });
  const off = scroll(c, 'friends', r.x, y, r.w, r.y + r.h - y, list.length * 34);
  list.forEach((f, i) => {
    const yy = y + i * 34 - off;
    panel(c, r.x, yy, r.w - 4, 31, 'wood');
    // kompisens kupa till vänster, så att namn och rang får hela mitten (rangen kapades förr)
    miniHive(c, f.kupa, r.x + 2, yy + 1);
    if (f.inne) rect(c, r.x + 40, yy + 6, 3, 3, PAL.gr0);
    text(c, fit(f.namn || '?', r.w - 82), r.x + 45, yy + 4, { color: PAL.cream, outline: PAL.tr4 });
    const fh = f.vk === vk ? f.vh | 0 : 0;
    text(c, fit(`${rangText(f.rang)} · ${fmt(fh)}`, r.w - 80), r.x + 45, yy + 16, { color: PAL.g1 });
    if (fh > 0 && i === 0 && fh >= mine) icon(c, 'crown', r.x + 22, yy - 3);
    const sent = S.swarm.sent[f.kod] === new Date().toDateString();
    iconButton(c, r.x + r.w - 28, yy + 5, sent ? 'check' : 'bee', async () => { if (sent) return; const j = await vanner.svarm?.(f.kod); if (j?.ok) { S.swarm.sent[f.kod] = new Date().toDateString(); persist(); play('bi_ut'); say1(L(['A swarm bee flew to {0}.', 'Ett svärmbi flög till {0}.'], f.namn), 'good'); G.st8('svarmbi'); } else say1(L(['No connection right now.', 'Ingen kontakt just nu.']), 'bad'); }, { size: 20, kind: sent ? 'dark' : 'honey' });
  });
  endScroll(c);
};
// --- inställningar ---
const toggle = (c, x, y, w, label, on, fn, ic) => {
  hit(x, y, w, 20, fn);
  panel(c, x, y, w, 20, 'wood');
  icon(c, ic, x + 3, y + 2);
  text(c, label, x + 22, y + 6, { color: PAL.cream, outline: PAL.tr4 });
  rect(c, x + w - 30, y + 5, 24, 10, PAL.bk5); rect(c, x + w - 29, y + 6, 22, 8, on ? PAL.gr3 : PAL.bk3); rect(c, on ? x + w - 17 : x + w - 29, y + 6, 10, 8, on ? PAL.gr0 : PAL.pp3);
};
M.lang = (c) => {
  const r = modal(c, 232, 256, L(['Language', 'Språk']), () => { G.modal = 'settings'; }, 'paper');
  const w = Math.floor((r.w - 4) / 2);
  LANGS.forEach(([id, namn], i) => {
    const x = r.x + (i % 2) * (w + 4), y = r.y + Math.floor(i / 2) * 26;
    button(c, x, y, w, 22, namn, () => setLang(id), { kind: id === LANG ? 'leaf' : 'wood' });
  });
};
M.settings = (c) => {
  const r = modal(c, 232, 387, L(['Settings', 'Inställningar']), G.close, 'paper');
  let y = r.y;
  toggle(c, r.x, y, r.w, L(['Music', 'Musik']), musicOn(), () => setMusic(!musicOn()), 'music'); y += 23;
  toggle(c, r.x, y, r.w, L(['Sound', 'Ljud']), soundOn(), () => setSfx(!soundOn()), 'sound'); y += 23;
  toggle(c, r.x, y, r.w, L(['Ambience', 'Miljöljud']), envOn(), () => setEnv(!envOn()), 'meadow'); y += 23;
  toggle(c, r.x, y, r.w, L(['Reminders', 'Påminnelser']), notisOn(), () => setNotis(!notisOn()), 'clock'); y += 23;
  const b = (label, ic, fn, kind = 'wood') => { button(c, r.x, y, r.w, 22, label, fn, { kind, icon: ic }); y += 25; };
  b(`${L(['Language', 'Språk'])}: ${langName()}`, 'info', () => { G.modal = 'language'; G.modal = 'lang'; });
  b(L(['Show the guide', 'Visa guiden']), 'book', () => { G.close(); G.guideRestart?.(); }, 'honey');
  b(L(['More games from 8bitcat', 'Fler spel från 8bitcat']), 'more', () => { G.modal = 'more'; G.st8('fler_spel'); }, 'leaf');
  b(L(['Restore purchases', 'Återställ köp']), 'shop', async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : n > 0 ? L(['Purchases restored.', 'Köpen är återställda.']) : L(['Nothing to restore.', 'Inget att återställa.'])); });
  b(L(['Rate the game', 'Betygsätt spelet']), 'star', () => openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`));
  b(L(['Reset my friend code', 'Nollställ min vänkod']), 'friends', async () => {
    if (G.resetAsk !== Math.floor(G.t / 8)) { G.resetAsk = Math.floor(G.t / 8); say1(L(['Tap again to erase your code and friends from the server.', 'Tryck igen för att radera din kod och dina vänner från servern.'])); return; }
    const q = await vanner.nollstall(); G.resetAsk = null;
    say1(q.ok ? L(['Erased. You have a new code.', 'Raderat. Du har fått en ny kod.']) : L(['Could not reach the server. Try again later.', 'Kunde inte nå servern. Försök igen senare.']), q.ok ? 'good' : 'bad');
  });
  // s5: kupans utseende; integritet och support delar en rad så att rutan inte växer
  b(L(['Hive decor', 'Kupans utseende']), 'hive', () => { G.modal = 'decor'; G.st8('dekor_oppnad'); }, 'honey');
  const hw = Math.floor((r.w - 4) / 2);
  button(c, r.x, y, hw, 22, L(['Privacy', 'Integritet']), () => openUrl(WEB + 'privacy.html'), { kind: 'wood', icon: 'info' });
  button(c, r.x + hw + 4, y, r.w - hw - 4, 22, L(['Support', 'Support']), () => openUrl(WEB + 'support.html'), { kind: 'wood', icon: 'info' }); y += 25;
  text(c, `Combhollow Hive ${VERSION}${G.appinfo ? ' · ' + G.appinfo : ''} · 8bitcat`, r.x + r.w / 2, r.y + r.h - 9, { align: 'c', color: PAL.pp4 });
};
// --- s5: kupans utseende – dekor som låses upp med åren och kan slås av och på ---
M.decor = (c) => {
  const r = modal(c, 232, 384, L(['Hive decor', 'Kupans utseende']), () => { G.modal = 'settings'; }, 'paper');
  let y = r.y;
  para(c, L(['New decor for the hive unlocks every year. Tap to turn it on or off.', 'Ny dekor till kupan låses upp varje år. Tryck för att slå på eller av.']), r.x, y, r.w, { color: PAL.tr3 }); y += 26;
  for (const [k, d] of Object.entries(DECOR)) {
    const open = decorOpen(k), on = decorOn(k);
    panel(c, r.x, y, r.w, 54, open ? 'wood' : 'paper');
    const sp = decorSprite(k === 'moss' ? 'moss_2' : k === 'fungi' ? 'shelf' : k === 'pots' ? 'pots' : 'lantern', season());
    if (open) blit(c, sp, r.x + 24 - Math.round(sp.width / 2), y + 28 - Math.round(sp.height / 2)); else { rect(c, r.x + 8, y + 17, 32, 22, PAL.pp2); icon(c, 'lock', r.x + 16, y + 20); }
    text(c, L(d.name), r.x + 50, y + 6, { color: open ? PAL.cream : PAL.tr3, outline: open ? PAL.tr4 : undefined });
    para(c, open ? L(d.what) : L(['Unlocks in year {0}', 'Låses upp år {0}'], d.year), r.x + 50, y + 19, r.w - 102, { color: open ? PAL.pp1 : PAL.pp4 });
    if (open) button(c, r.x + r.w - 48, y + 16, 44, 22, on ? L(['On', 'På']) : L(['Off', 'Av']), () => { decorToggle(k); play('klick'); }, { kind: on ? 'leaf' : 'wood' });
    y += 58;
  }
  // p6: vaxets färg – vanligt, guld (Hela trädet) och de tre köpen; ett tryck väljer, eller köper det man inte har
  text(c, L(['Wax colour', 'Vaxets färg']), r.x, y + 2, { color: PAL.bk5 }); y += 14;
  const val = SKINS.filter((sk) => sk !== 'gold' || owns('tree')), sw = Math.floor((r.w - (val.length - 1) * 4) / val.length), nu = combSkin();
  const skinNamn = (sk) => (sk === '' ? L(['Plain', 'Vanligt']) : sk === 'gold' ? L(['Gold', 'Guld']) : L(PRODUCTS[Object.keys(PRODUCTS).find((pk) => PRODUCTS[pk].skin === sk)].name));
  val.forEach((sk, i) => {
    const sx = r.x + i * (sw + 4), k = Object.keys(PRODUCTS).find((pk) => PRODUCTS[pk].skin === sk), har = skinOwned(sk);
    panel(c, sx, y, sw, 44, sk === nu ? 'honey' : 'wood');
    blit(c, cellIcon('HO', 1, sk), sx + Math.round(sw / 2) - 11, y + 4);
    if (!har) text(c, fit(priceText(k), sw - 4), sx + sw / 2, y + 30, { align: 'c', color: PAL.g1 });
    else if (sk === nu) rect(c, sx + sw / 2 - 6, y + 34, 12, 2, PAL.gr3);
    hit(sx, y, sw, 44, () => { play('klick'); if (har) { S.skin = sk; persist(); G.st8('vax_' + (sk || 'vanligt')); } else kopNu(k, () => tack(k)); });
  });
  text(c, fit(L(['Chosen: {0}', 'Vald: {0}'], skinNamn(nu)), r.w), r.x + r.w / 2, y + 49, { align: 'c', color: PAL.tr3 });
};
// --- «Fler spel» (appar.8bitcat.io via flerspel8.js; reserv utan nät) ---
const moreReserv = () => MORE.filter((g) => !g.bara || g.bara === LANG).map((g) => ({ id: g.id, namn: g[LANG] || g.en || g.sv, ikon: `img/more/${g.id}.jpg`, url: `https://apps.apple.com/app/id${g.id}?pt=129555837&ct=combhollow-flerspel&mt=8` }));
let moreList = null, moreLaddar = false;
function moreLista() {
  if (!moreLaddar) {
    moreLaddar = true;
    const f = window.flerspel8;
    if (f?.hamta) f.hamta({ app: 'combhollow', bundle: 'io.eightbitcat.combhollowhive', reserv: moreReserv() }).then((l) => { moreList = l; }, () => { moreList = moreReserv(); });
    else moreList = moreReserv();
  }
  return (moreList || moreReserv()).filter((g) => g && String(g.id) !== APP_STORE_ID);
}
const moreIcons = {};
function moreIcon(g) {
  const id = g.id;
  if (!(id in moreIcons)) {
    const i = new Image(); moreIcons[id] = null; let reserv = false;
    i.onload = () => { moreIcons[id] = i; };
    i.onerror = () => { if (!reserv) { reserv = true; i.src = `img/more/${id}.jpg`; } };
    i.src = g.ikon || `img/more/${id}.jpg`;
  }
  return moreIcons[id];
}
M.more = (c) => {
  const r = modal(c, 236, 330, L(['More games', 'Fler spel']), G.close, 'paper');
  const list = moreLista();
  const y0 = r.y + para(c, L(['Other games and apps from 8bitcat. A tap opens the App Store.', 'Andra spel och appar från 8bitcat. Ett tryck öppnar App Store.']), r.x, r.y, r.w, { color: PAL.tr3 }) * LINE + 3;
  const rowH = 38, off = scroll(c, 'more', r.x, y0, r.w, r.y + r.h - y0, list.length * rowH);
  list.forEach((g, i) => {
    const yy = y0 + i * rowH - off;
    if (yy < y0 - rowH || yy > r.y + r.h) return;
    panel(c, r.x, yy, r.w - 4, rowH - 3, 'wood');
    const im = moreIcon(g);
    rect(c, r.x + 3, yy + 2, 30, 30, PAL.bk5);
    if (im) { c.save(); c.imageSmoothingEnabled = true; c.drawImage(im, r.x + 4, yy + 3, 28, 28); c.restore(); }
    para(c, g.namn, r.x + 38, yy + 6, r.w - 64, { color: PAL.cream, outline: PAL.tr4 });
    icon(c, 'play', r.x + r.w - 24, yy + 9);
    hit(r.x, yy, r.w - 4, rowH - 3, () => { G.st8('fler_spel_tryck'); openUrl(g.url || `https://apps.apple.com/app/id${g.id}`); });
  });
  endScroll(c);
};
// --- spelets egen ruta före Apples fråga om notiser ---
M.notis = (c) => {
  const r = modal(c, 214, 176, L(['Bees are flying!', 'Bina flyger!']), null, 'wax');
  icon(c, 'bee', r.x + r.w / 2 - 8, r.y);
  para(c, L(['Shall I tell you when the bees come home with a full load, and when the meadow\'s flower of the day is blooming?', 'Ska jag säga till när bina kommer hem med full last, och när dagens blomma slår ut på ängen?']), r.x, r.y + 20, r.w, { color: PAL.bk4, align: 'c' });
  para(c, L(['At most two a day, never at night. You can turn it off in the settings.', 'Högst två om dagen, aldrig på natten. Du kan stänga av det i inställningarna.']), r.x, r.y + 74, r.w, { color: PAL.tr3, align: 'c' });
  button(c, r.x, r.y + r.h - 50, r.w, 24, L(['Yes, tell me', 'Ja, säg till']), () => { G.close(); askOnce(); }, { kind: 'leaf', icon: 'clock' });
  button(c, r.x + 30, r.y + r.h - 22, r.w - 60, 20, L(['Not now', 'Inte nu']), () => { declineAsk(); G.close(); }, { kind: 'paper' });
};
// --- startsvärmen (erbjudande en gång) ---
M.starter = (c) => {
  const r = modal(c, 214, 184, productName('starter'), G.close, 'wax');
  for (let i = 0; i < 5; i++) drawBee(c, r.x + r.w / 2 - 30 + i * 15, r.y + 10 + Math.sin(G.t * 3 + i) * 3, G.t + i, i % 2 === 0);
  let y = r.y + 26 + para(c, L(PRODUCTS.starter.what), r.x, r.y + 26, r.w, { color: PAL.bk4, align: 'c' }) * LINE + 4;
  // vad det ger i spelarens egen kupa (rapporten 18 dec, u5)
  const C = caps(), rows = [['bee', S.bees, S.bees + 5], ['honey', Math.floor(S.res.honey), Math.floor(Math.min(C.honey, S.res.honey + 300))]];
  rows.forEach(([k, a, b], i) => { const t = `${fmt(a)} → ${fmt(b)}`, tw = textW(t) + 11, x = Math.round(r.x + r.w / 2 - tw / 2); icon8(c, k, x, y + i * 11); text(c, t, x + 11, y + i * 11, { color: PAL.gr5 }); });
  y += 24;
  text(c, L(['Only for the next {0} hours', 'Bara i {0} timmar till'], Math.max(0, Math.ceil((S.starterUntil - Date.now()) / 3600e3))), r.x + r.w / 2, y, { align: 'c', color: PAL.r2 });
  // prisknappen köper direkt (förr stängde den rutan och öppnade butiken)
  button(c, r.x, r.y + r.h - 24, r.w, 22, priceText('starter'), () => kopNu('starter', () => tack('starter')), { kind: 'leaf', icon: 'bee' });
};
// --- en droppe nektar (när förrådet nästan räcker) ---
M.nectar = (c) => {
  const r = modal(c, 210, 150, productName('nectar'), G.close, 'wax');
  icon(c, 'drop', r.x + r.w / 2 - 8, r.y);
  para(c, L(['You are close to the winter goal. A drop of nectar fills your honey stores right now.', 'Du är nära vintermålet. En droppe nektar fyller honungsförrådet direkt.']), r.x, r.y + 20, r.w, { color: PAL.bk4, align: 'c' });
  button(c, r.x, r.y + r.h - 24, r.w, 22, priceText('nectar'), () => kopNu('nectar', () => { G.close(); say1(L(['The stores are full!', 'Förrådet är fullt!']), 'good'); }), { kind: 'leaf', icon: 'drop' });
};
export { sel, happyMoment, hiveCode };
