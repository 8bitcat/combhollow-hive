// Startskärmen (motellet i dimman), gästboken (nätterna 1–20 + arkivet) och alla rutor: nattens nya regel, berättelsen,
// gryningen, mörkret, paus, butiken och förrådet, dagens gåva, dagens gäst, kompisar, inställningar, fler spel, slut.
import { V, PAL, rect, panel, icon, glow, fog, rain, blit, sprite, rows } from './gfx.js';
import { text, para, textW, LINE, wrap } from './font.js';
import { hit, button, iconButton, modal, scroll, endScroll, dot, scrollTo } from './ui.js';
import { G, say1 } from './app.js';
import { L, LANG, LANGS, setLang, langName } from './i18n.js';
import { play, music, ambience, setMusic, setSfx, musicOn, soundOn, radio } from './sound.js';
import { RULES, STORY, ENDINGS, ENDING_ORDER, GEAR, GEAR_ORDER, MORE, FREE_NIGHTS, LAST_NIGHT, SECRET_NIGHT, RULE_NIGHT, newRules, LAKE_FIRST, LAKE_LAST, LAKE_FREE, isLake, lakeNo, REGISTER, REGISTER_ORDER, LOST, LOST_ORDER, LOST_REWARD, DECOR, DECOR_ORDER, MISSIONS, MISSION_PAY, MISSION_BONUS, EVENT, WHATS_NEW } from './data.js';
import { S, persist, canPlay, lockedByPay, owns, ORDER, PRODUCTS, hasGear, buyGear, giftReady, takeGift, GIFTS, streakNow, dailyDone, nick, rollNick, perfectNights, lakeOpen, lakeNight, regCount, lostCount, hasDecor, buyDecor, useDecor, missions, claimMission, missionsReady, eventOn, eventGiftReady, takeEventGift } from './state.js';
import { buy, restore, priceText, canBuy } from './shop.js';
import { askOnce, declineAsk, notisOn, setNotis } from './notify.js';
import { vanner } from './vanner.js';
import { startNight, N, quitNight } from './night.js';
import { guestSprite, photoSprite, GW, makeGuest, rng, seedOf, silhouette } from './guests.js';
import { gcAvailable, gcShow } from './gamecenter.js';
import { VERSION, APP_STORE_ID, WEB } from './config.js';

const openUrl = (u) => { try { window.open(u, '_blank'); } catch { /* ok */ } };
export const productName = (k) => L({ guestbook: ['The Full Guestbook', 'Hela gästboken'], toolbox: ['The Porter\'s Toolbox', 'Portierns verktygslåda'], secret: ['The Secret Night', 'Hemliga natten'], lakewing: ['The Lake Wing', 'Sjöflygeln'], keepsake: ['Keepsake Cabinet', 'Minnesskåpet'] }[k]);
const productWhat = (k) => L({ guestbook: ['Nights 8–20 and all five endings.', 'Nätterna 8–20 och alla fem slut.'], toolbox: ['UV lamp that shows hidden details, a second camera and one breather every night.', 'UV-lampa som visar dolda detaljer, en extra kamera och ett andrum varje natt.'], secret: ['A bonus night: the owner\'s own story, 1961.', 'En bonusnatt: ägarens egen berättelse, 1961.'], lakewing: ['Lake Wing nights 2–8: six new rules and the end of the ice.', 'Sjöflygelns nätter 2–8: sex nya regler och slutet på isen.'], keepsake: ['Gold bell and red velvet for your desk, and you find lost things more often.', 'Guldklocka och röd sammet till disken, och du hittar borttappade saker oftare.'] }[k]);
const opened = (n) => (isLake(n) ? lakeOpen() && n <= lakeNight() : n <= S.night);

// ---------- spela ----------
export function playNight(n) {
  if (n === SECRET_NIGHT) { if (!owns('secret')) { G.show('shop', { mark: 'secret' }); return; } if (!Object.keys(S.endings).length) { say1(L(['Reach an ending first.', 'Nå ett slut först.'])); return; } }
  else if (isLake(n)) {
    if (!lakeOpen()) { say1(L(['The Lake Wing opens after night 7.', 'Sjöflygeln öppnar efter natt 7.'])); return; }
    if (lockedByPay(n)) { G.show('shop', { mark: 'lakewing', pitch: L(['The ice holds six more nights …', 'Isen håller sex nätter till …']) }); return; }
    if (n > lakeNight()) { say1(L(['Survive the night before first.', 'Klara natten före först.'])); return; }
  }
  else if (lockedByPay(n)) { G.show('shop', { mark: 'guestbook', pitch: L(['The guestbook continues after night 7 …', 'Gästboken fortsätter efter natt 7 …']) }); return; }
  else if (n > S.night) { say1(L(['Survive the night before first.', 'Klara natten före först.'])); return; }
  startNight(n);
}
export function playCurrent() { playNight(Math.min(S.night, LAST_NIGHT)); }
export function playLake() { if (!S.seen.lakeVisit) { S.seen.lakeVisit = 1; persist(); } if (!lakeOpen()) { G.show('lakeopen', { locked: true }); return; } playNight(lakeNight()); }
export function playDaily() { if (dailyDone()) { G.show('dailydone'); return; } startNight(0, { daily: true }); }

// ---------- startskärmen: motellet i dimman ----------
function motel(c, x, y, w, h, t) {
  // himmel i band
  const sky = [PAL.ink, '#121a1a', PAL.d1, PAL.d2];
  sky.forEach((col, i) => rect(c, x, y + Math.round(i * h * 0.12), w, Math.ceil(h * 0.12) + 1, col));
  rect(c, x, y + h * 0.48, w, h * 0.52, PAL.d2);
  for (let i = 0; i < 18; i++) { const hh = (i * 2654435761) >>> 0; if ((t * 0.7 + i) % 9 > 0.3) rect(c, x + hh % w, y + (hh >> 8) % Math.round(h * 0.3), 1, 1, PAL.sage); }
  glow(c, x + w * 0.8, y + 18, 12, PAL.pale, 0.8); rect(c, x + w * 0.8 - 3, y + 15, 6, 6, PAL.pale2);
  // träd i silhuett
  for (let i = 0; i < 9; i++) { const tx = x + i * (w / 8) - 6, th = 30 + ((i * 37) % 22); for (let k = 0; k < th; k += 3) rect(c, tx + 6 - k / 5, y + h * 0.5 - th + k, k / 2.5 + 2, 3, PAL.ink); }
  // motellet: en låg länga med åtta dörrar och receptionen till vänster
  const by = y + h * 0.5, bw = Math.round(w * 0.86), bx = Math.round(x + (w - bw) / 2);
  rect(c, bx - 4, by - 30, bw + 8, 4, PAL.moss); rect(c, bx, by - 26, bw, 30, PAL.d3);
  rect(c, bx, by - 26, 46, 30, '#2e3d38');
  const off = Math.floor((t * 0.3) % 8);
  rect(c, bx + 8, by - 18, 30, 12, PAL.brass2); glow(c, bx + 23, by - 12, 26, PAL.brass, 0.9); rect(c, bx + 9, by - 17, 28, 10, PAL.brass0);
  for (let i = 0; i < 8; i++) {
    const dx = bx + 54 + i * Math.floor((bw - 60) / 8);
    rect(c, dx, by - 20, 9, 20, PAL.ink); rect(c, dx + 1, by - 19, 7, 19, i === 5 ? PAL.red2 : PAL.d1);
    text(c, String(i + 1), dx + 3, by - 30 + 1, { color: i === 5 ? PAL.red0 : PAL.sage });
    if ((i === 2 || i === 6) && Math.floor(t * 0.5 + i) % 5) { rect(c, dx + 11, by - 17, 5, 5, PAL.brass); glow(c, dx + 13, by - 15, 8, PAL.brass, 0.6); }
    if (i === 5 && off === 3) rect(c, dx + 2, by - 16, 5, 6, PAL.pale2);
  }
  // skylten: HOLLOWMERE och ett blinkande LEDIGT/VACANCY
  const sx = bx + 4, sy = by - 66;
  rect(c, sx + 18, sy + 20, 2, 16, PAL.ink);
  panel(c, sx, sy, 60, 22, 'metal');
  text(c, 'MOTEL', sx + 30, sy + 6, { align: 'c', color: PAL.crt0 });
  const vac = Math.floor(t * 1.4) % 7 !== 0;
  text(c, L(['VACANCY', 'LEDIGT']), sx + 30, sy + 26 + 0, { align: 'c', color: vac ? PAL.red0 : PAL.red2, outline: PAL.ink });
  if (vac) glow(c, sx + 30, sy + 30, 18, PAL.red0, 0.8);
  // sjön med spegling och dimma
  const ly = by + 8;
  rect(c, x, ly, w, y + h - ly, '#16302c');
  for (let i = 0; i < 12; i++) { const yy = ly + 3 + i * 4, xx = x + ((i * 53 + Math.floor(t * 6)) % w); rect(c, xx, yy, 8 + (i % 3) * 4, 1, PAL.lake); }
  rect(c, bx + 9, ly + 3, 28, 1, PAL.brass2); rect(c, bx + 12, ly + 7, 22, 1, PAL.brass3);
  fog(c, x, y + h * 0.3, w, h * 0.7, t, 0.26);
}
export function drawHome(c) {
  const t = G.t, cx = V.cx, cw = V.cw;
  rect(c, 0, 0, V.W, V.H, PAL.ink);
  const mh = Math.round(Math.min(220, V.H * 0.46));
  motel(c, 0, V.top, V.W, mh, t);
  // logga
  const ly = V.top + 14;
  text(c, 'HOLLOWMERE', V.W / 2, ly, { align: 'c', scale: 2, color: PAL.pale, outline: PAL.ink });
  text(c, L(['MOTEL · NIGHT DESK', 'MOTEL · NATTPORTIER']), V.W / 2, ly + 22, { align: 'c', color: PAL.brass, outline: PAL.ink });
  // lönen och sviten
  icon(c, 'key', cx + 4, V.top + mh - 20, PAL.brass, PAL.brass2); text(c, `${S.pay}`, cx + 21, V.top + mh - 16, { color: PAL.brass0, outline: PAL.ink });
  const sn = streakNow();
  if (sn > 0) { icon(c, 'flame', cx + cw - 36, V.top + mh - 20, PAL.red0, PAL.brass); text(c, String(sn), cx + cw - 18, V.top + mh - 16, { color: PAL.white, outline: PAL.ink }); }
  let y = V.top + mh + 8;
  const n = Math.min(S.night, LAST_NIGHT), paid = lockedByPay(n);
  const sub = S.night > LAST_NIGHT || (S.done[LAST_NIGHT] && n === LAST_NIGHT) ? L(['Night 20 – again', 'Natt 20 – igen']) : L(['Night {0}', 'Natt {0}'], n);
  button(c, cx + 8, y, cw - 16, 34, '', () => playCurrent(), { kind: 'brass' });
  icon(c, paid ? 'lock' : 'moon', cx + 18, y + 8, PAL.ink, PAL.brass);
  text(c, L(['TAKE THE NIGHT SHIFT', 'TA NATTSKIFTET']), cx + 40, y + 7, { color: PAL.ink });
  text(c, sub, cx + 40, y + 19, { color: PAL.brass3 });
  y += 40;
  // dagens gäst
  button(c, cx + 8, y, cw - 16, 26, dailyDone() ? L(['Daily guest ✓', 'Dagens gäst ✓']) : L(['Daily guest', 'Dagens gäst']), playDaily, { kind: 'crt', icon: 'bell', dot: !dailyDone() });
  y += 30;
  // Sjöflygeln (1.1): alltid synlig, med NY tills man varit där
  const lo = lakeOpen(), ln = lakeNight();
  const lakeLab = lo ? L(['The Lake Wing · night {0}/8', 'Sjöflygeln · natt {0}/8'], lakeNo(ln)) : L(['The Lake Wing · after night 7', 'Sjöflygeln · efter natt 7']);
  button(c, cx + 8, y, cw - 16, 24, lakeLab, playLake, { kind: lo ? 'dark' : 'dark', icon: lo && !lockedByPay(ln) ? 'moon' : 'lock' });
  if (!S.seen.lakeVisit) newTag(c, cx + cw - 4, y - 4, true);
  y += 30;
  // ikonraden
  const items = [
    ['gift', L(['Gift', 'Gåva']), () => G.show('gift'), giftReady() || eventGiftReady()],
    ['tasks', L(['Tasks', 'Uppdrag']), () => G.show('missions'), missionsReady() || !S.seen.missions],
    ['book', L(['Book', 'Gästbok']), () => G.go('book'), false],
    ['shop', L(['Shop', 'Butik']), () => G.show('shop'), false],
    ['friends', L(['Friends', 'Vänner']), () => G.show('friends'), false],
    ['gear', L(['Options', 'Inställn.']), () => G.show('settings'), false],
  ];
  const iw = Math.floor((cw - 16) / items.length);
  // långa ord (1.2, 15 språk): krockar två grannar läggs varannan etikett en rad lägre
  const lw = items.map((it) => textW(it[1])), trapp = lw.some((w, i) => i && (w + lw[i - 1]) / 2 > iw - 6);
  items.forEach(([ic, lab, fn, d], i) => {
    const x = cx + 8 + i * iw + Math.floor((iw - 26) / 2);
    iconButton(c, x, y, ic, fn, { size: 26, dot: d });
    text(c, lab, x + 13, y + 30 + (trapp && i % 2 ? 9 : 0), { align: 'c', color: PAL.sage2 });
  });
  y += trapp ? 54 : 46;
  // händelsen (Sjöflygeln öppnar) i stället för nästa mål medan den pågår
  const nx = Math.min(S.night, LAST_NIGHT), fresh = newRules(nx);
  if (eventOn() && y + 26 < V.H - V.bot - 14) {
    panel(c, cx + 8, y, cw - 16, 26, 'brass');
    icon(c, 'star', cx + 12, y + 5, PAL.ink, PAL.brass0);
    para(c, L(EVENT.name) + ' · ' + L(['until {0}', 'till {0}'], EVENT.to.slice(5).replace('-', '/')), cx + 30, y + 4, cw - 44, { color: PAL.ink });
    text(c, L(['Double wages in the Lake Wing', 'Dubbel lön i Sjöflygeln']), cx + 30, y + 15, { color: PAL.brass3 });
    hit(cx + 8, y, cw - 16, 26, () => G.show('event'));
  } else if (y + 26 < V.H - V.bot - 14) {
    panel(c, cx + 8, y, cw - 16, 26, 'metal');
    const goal = S.night > FREE_NIGHTS && !owns('guestbook') ? L(['Next: the guestbook continues after night 7', 'Nästa: gästboken fortsätter efter natt 7'])
      : fresh.length ? L(['Next: night {0} – new rule: {1}', 'Nästa: natt {0} – ny regel: {1}'], nx, L(RULES[fresh[0]].short)) : L(['Next: night {0}', 'Nästa: natt {0}'], nx);
    para(c, goal, cx + 14, y + 4, cw - 28, { color: PAL.pale2 });
  }
  text(c, L(['More games from 8bitcat', 'Fler spel från 8bitcat']), V.W / 2, V.H - V.bot - 12, { align: 'c', color: PAL.moss2 });
  hit(cx + 30, V.H - V.bot - 16, cw - 60, 14, () => { G.show('more'); G.st8('fler_spel'); });
}

// «NY»-märket (E6): röd bricka med vit text som blinkar lite
// NY-märket; right = x är högerkanten (långa ord som NOUVEAU håller sig innanför)
export function newTag(c, x, y, right = false) { const on = Math.floor(G.t * 2) % 4 !== 0, w = textW(L(['NEW', 'NY'])) + 6; if (right) x -= w; rect(c, x, y, w, 10, PAL.ink); rect(c, x + 1, y + 1, w - 2, 8, on ? PAL.red0 : PAL.red); text(c, L(['NEW', 'NY']), x + 3, y + 2, { color: PAL.white }); }

// ---------- gästboken: nätterna och arkivet ----------
export function drawBook(c) {
  const cx = V.cx, cw = V.cw;
  rect(c, 0, 0, V.W, V.H, PAL.d1);
  for (let x = 3; x < V.W; x += 7) rect(c, x, 0, 1, V.H, PAL.d2);
  iconButton(c, cx + 6, V.top + 6, 'back', () => G.go('home'));
  text(c, L(['THE GUESTBOOK', 'GÄSTBOKEN']), V.W / 2, V.top + 12, { align: 'c', color: PAL.pale });
  const y0 = V.top + 36, h = V.H - V.bot - y0 - 4;
  const cols = 4, cwid = Math.floor((cw - 16) / cols), ch = 44;
  const rowsN = Math.ceil(LAST_NIGHT / cols);
  const extraH = 160 + 24 + 2 * ch + 24 + 5 * 50 + 24 + 2 * 40 + 70;
  const off = scroll(c, 'book', cx, y0, cw, h, rowsN * ch + extraH);
  for (let n = 1; n <= LAST_NIGHT; n++) {
    const i = n - 1, x = cx + 8 + (i % cols) * cwid, y = y0 + Math.floor(i / cols) * ch - off;
    const open = n <= S.night, paid = lockedByPay(n), next = n === S.night + 1 || (n === S.night && !S.done[n]);
    panel(c, x, y, cwid - 4, ch - 4, open ? 'paper' : 'metal');
    if (open) {
      text(c, L(['NIGHT {0}', 'NATT {0}'], n), x + (cwid - 4) / 2, y + 5, { align: 'c', color: PAL.ink });
      const st = S.best[n] || 0;
      for (let k = 0; k < 3; k++) text(c, k < st ? '★' : '☆', x + (cwid - 4) / 2 - 12 + k * 9, y + 17, { color: k < st ? PAL.brass2 : PAL.sage });
      if (paid) icon(c, 'lock', x + (cwid - 4) / 2 - 8, y + 24, PAL.red, PAL.pale);
    } else {
      // nästa natts sida syns med suddig rubrik
      const blur = n === S.night + 1;
      text(c, blur ? (Math.floor(G.t * 3) % 2 ? L(['N▒GHT ', 'N▒TT ']) : L(['NI▒HT ', 'NA▒T '])) + n : '· · ·', x + (cwid - 4) / 2, y + 12, { align: 'c', color: blur ? PAL.sage : PAL.moss });
      if (paid) icon(c, 'lock', x + (cwid - 4) / 2 - 8, y + 22, PAL.red0, PAL.d2);
    }
    if (next && open) dot(c, x + cwid - 10, y - 2);
    hit(x, y, cwid - 4, ch - 4, () => G.show('nightinfo', { n }));
  }
  // arkivet: fem slut och hemliga natten
  let y = y0 + rowsN * ch + 6 - off;
  text(c, L(['THE ARCHIVE · ENDINGS', 'ARKIVET · SLUTEN']), V.W / 2, y, { align: 'c', color: PAL.brass });
  y += 14;
  // fem slut, tre per rad (1.2: bredare rutor så att långa ord på alla 15 språk får plats)
  const ew = Math.floor((cw - 16) / 3), erows = Math.ceil(ENDING_ORDER.length / 3), y0e = y;
  ENDING_ORDER.forEach((k, i) => {
    const rad = Math.floor(i / 3), iRad = i % 3, nRad = Math.min(3, ENDING_ORDER.length - rad * 3);
    const x = cx + 8 + iRad * ew + Math.round(((3 - nRad) * ew) / 2), has = S.endings[k], y = y0e + rad * 46;
    panel(c, x, y, ew - 4, 40, has ? 'brass' : 'metal');
    if (has) { icon(c, 'star', x + (ew - 4) / 2 - 8, y + 4, PAL.ink, PAL.brass0); para(c, L(ENDINGS[k].name), x + 2, y + 21, ew - 8, { color: PAL.ink, align: 'c', scale: 1 }); }
    else text(c, '?', x + (ew - 4) / 2, y + 16, { align: 'c', color: PAL.moss2 });
    hit(x, y, ew - 4, 40, () => (has ? G.show('ending', { k, again: true }) : say1(L(['An ending you have not found yet.', 'Ett slut du inte hittat än.']))));
  });
  y += 46 * erows + 2;
  button(c, cx + 8, y, cw - 16, 26, L(['The Secret Night', 'Hemliga natten']), () => playNight(SECRET_NIGHT), { kind: owns('secret') ? 'crt' : 'dark', icon: owns('secret') ? 'moon' : 'lock' });
  y += 32;
  text(c, L(['Perfect nights: {0} · Calls answered: {1}', 'Felfria nätter: {0} · Besvarade samtal: {1}'], perfectNights(), S.calls), V.W / 2, y, { align: 'c', color: PAL.sage });
  y += 18;
  // Sjöflygeln: nätterna 22–29
  text(c, L(['THE LAKE WING', 'SJÖFLYGELN']), V.W / 2, y, { align: 'c', color: '#9fd0dc' });
  if (!S.seen.lakeVisit) newTag(c, V.W / 2 + textW(L(['THE LAKE WING', 'SJÖFLYGELN'])) / 2 + 4, y - 1);
  y += 14;
  for (let n = LAKE_FIRST; n <= LAKE_LAST; n++) {
    const i = n - LAKE_FIRST, x = cx + 8 + (i % cols) * cwid, yy = y + Math.floor(i / cols) * ch;
    const open = opened(n), paid = lockedByPay(n);
    panel(c, x, yy, cwid - 4, ch - 4, open ? 'paper' : 'metal');
    if (open) rect(c, x + 2, yy + 2, cwid - 8, 2, '#9fc4cc');
    text(c, open ? L(['ICE {0}', 'IS {0}'], lakeNo(n)) : '· · ·', x + (cwid - 4) / 2, yy + (open ? 7 : 12), { align: 'c', color: open ? PAL.ink : PAL.moss });
    if (open) { const st = S.best[n] || 0; for (let k = 0; k < 3; k++) text(c, k < st ? '★' : '☆', x + (cwid - 4) / 2 - 12 + k * 9, yy + 19, { color: k < st ? PAL.brass2 : PAL.sage }); }
    if (paid) icon(c, 'lock', x + (cwid - 4) / 2 - 8, yy + (open ? 24 : 22), open ? PAL.red : PAL.red0, open ? PAL.pale : PAL.d2);
    hit(x, yy, cwid - 4, ch - 4, () => G.show('nightinfo', { n }));
  }
  y += 2 * ch + 8;
  // Sjöregistret: 25 varelser
  text(c, L(['THE LAKE REGISTER · {0}/{1}', 'SJÖREGISTRET · {0}/{1}'], regCount(), REGISTER_ORDER.length), V.W / 2, y, { align: 'c', color: PAL.brass });
  y += 14;
  const rw = Math.floor((cw - 16) / 5);
  REGISTER_ORDER.forEach((k, i) => {
    const x = cx + 8 + (i % 5) * rw, yy = y + Math.floor(i / 5) * 50, has = !!S.reg[k];
    if (yy + 46 < y0 - 10 || yy > y0 + h + 10) return;
    panel(c, x, yy, rw - 3, 46, has ? 'paper' : 'metal');
    c.save(); c.beginPath(); c.rect(x + 2, yy + 2, rw - 7, 42); c.clip();
    const g = regGuest(k);
    blit(c, has ? guestSprite(g, { glow: k === 'glow' }) : silhouette(g, PAL.d3), x + Math.floor((rw - 3) / 2) - 20, yy + 2 - (g.look.hy > 0 ? 2 : -8), 1);
    c.restore();
    if (!has) text(c, '?', x + (rw - 3) / 2, yy + 20, { align: 'c', color: PAL.moss2 });
    hit(x, yy, rw - 3, 46, () => G.show('regentry', { k }));
  });
  y += 5 * 50 + 6;
  // hittegodset: 12 saker
  text(c, L(['LOST & FOUND · {0}/{1}', 'HITTEGODS · {0}/{1}'], lostCount(), LOST_ORDER.length), V.W / 2, y, { align: 'c', color: PAL.brass });
  y += 14;
  const lw = Math.floor((cw - 16) / 6);
  LOST_ORDER.forEach((k, i) => {
    const x = cx + 8 + (i % 6) * lw, yy = y + Math.floor(i / 6) * 40, has = !!S.lost[k];
    panel(c, x, yy, lw - 3, 36, has ? 'paper' : 'metal');
    if (has) blit(c, lostSprite(k), x + Math.floor((lw - 3) / 2) - 10, yy + 4, 2); else text(c, '?', x + (lw - 3) / 2, yy + 14, { align: 'c', color: PAL.moss2 });
    hit(x, yy, lw - 3, 36, () => (has ? G.show('lostitem', { k }) : say1(L(['Not found yet. Look at dawn.', 'Inte hittad än. Titta i gryningen.']))));
  });
  y += 2 * 40 + 6;
  button(c, cx + 8, y, cw - 16, 24, L(['Desk decor', 'Dekor vid disken']), () => G.show('decor'), { kind: 'brass', icon: 'bell' });
  endScroll(c);
}

// en representativ gäst för varje varelse i registret (samma varje gång)
const regCache = {};
export function regGuest(k) { if (!regCache[k]) regCache[k] = makeGuest(rng(seedOf('reg-' + k)), 22, [k], k, new Set(), 0); return regCache[k]; }
export function lostSprite(k) {
  const it = LOST[k];
  return sprite('lost-' + k, 10, 10, (kk) => rows(kk, it.art, { '#': PAL.ink, o: it.col, d: PAL.brass3, w: PAL.white }));
}

// ---------- rutorna ----------
export const M = {};
export function drawModal(c) { (M[G.modal] || (() => G.close()))(c, G.mdata || {}); }

M.nightinfo = (c, d) => {
  const n = d.n, r = modal(c, 220, 190, isLake(n) ? L(['Lake Wing {0}', 'Sjöflygeln {0}'], lakeNo(n)) : L(['Night {0}', 'Natt {0}'], n), G.close, 'paper');
  const fresh = newRules(n);
  let y = r.y + 2;
  if (opened(n)) {
    para(c, L(['New tonight:', 'Nytt i natt:']), r.x, y, r.w, { color: PAL.moss }); y += LINE;
    fresh.forEach((k) => { y += para(c, '• ' + L(RULES[k].short), r.x, y, r.w, { color: PAL.ink }) * LINE; });
    if (!fresh.length) { y += para(c, L(['More guests, less light.', 'Fler gäster, mindre ljus.']), r.x, y, r.w, { color: PAL.ink }) * LINE; }
    y += 4;
    if (S.done[n]) { y += para(c, '«' + L(STORY[n][1]) + '»', r.x, y, r.w, { color: PAL.red2 }) * LINE; }
  } else para(c, isLake(n) && !lakeOpen() ? L(['The Lake Wing opens after night 7.', 'Sjöflygeln öppnar efter natt 7.']) : L(['The heading is too blurred to read. Survive the night before first.', 'Rubriken är för suddig att läsa. Klara natten före först.']), r.x, y, r.w, { color: PAL.moss });
  const can = opened(n);
  button(c, r.x, r.y + r.h - 26, r.w, 24, lockedByPay(n) ? (isLake(n) ? L(['Unlock the Lake Wing', 'Lås upp Sjöflygeln']) : L(['Unlock the guestbook', 'Lås upp gästboken'])) : L(['Take the shift', 'Ta skiftet']), () => { G.close(); playNight(n); }, { kind: lockedByPay(n) ? 'red' : 'brass', icon: lockedByPay(n) ? 'lock' : 'moon', disabled: !can && !lockedByPay(n) });
};

M.rulecard = (c, d) => {
  const ks = d.rules, iw = Math.min(222, V.cw - 8) - 14;
  const hh = ks.reduce((a, k) => a + (wrap(L(RULES[k].short), iw).length + wrap(L(RULES[k].how), iw).length) * LINE + 10, 0);
  const r = modal(c, 222, hh + 52, d.one ? L(['The rule', 'Regeln']) : L(['A new rule tonight', 'En ny regel i natt']), null, 'paper');
  let y = r.y + 2;
  ks.forEach((k) => {
    y += para(c, L(RULES[k].short), r.x, y, r.w, { color: PAL.red }) * LINE + 2;
    y += para(c, L(RULES[k].how), r.x, y, r.w, { color: PAL.ink }) * LINE + 8;
  });
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['Understood', 'Uppfattat']), G.close, { kind: 'brass', icon: 'check' });
};

M.story = (c, d) => {
  const s = STORY[d.n] || STORY[1], r = modal(c, 224, 176, d.intro ? L(['Hollowmere, 1961', 'Hollowmere, 1961']) : L(['The guestbook', 'Gästboken']), null, 'paper');
  let y = r.y + 2;
  y += para(c, L(s[0]), r.x, y, r.w, { color: PAL.ink }) * LINE + 8;
  para(c, L(s[1]), r.x, y, r.w, { color: PAL.red });
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['Continue', 'Fortsätt']), G.close, { kind: 'brass' });
};

// gryningen: hur det gick, lönen, berättelsen och utrustningen
M.dawn = (c, d) => {
  const iw = Math.min(230, V.cw - 8) - 14, st = STORY[d.n];
  const storyH = st ? (wrap(L(st[0]), iw).length + wrap(L(st[1]), iw).length) * LINE + 9 : 0;
  const extra = (d.found ? 26 : 0) + (d.bonus ? 12 : 0);
  const r = modal(c, 230, Math.min(V.H - V.top - V.bot - 20, 13 + 22 + 12 + 30 + 14 + storyH + 6 + 52 + 20 + extra), L(['Dawn – 06:00', 'Gryning – 06:00']), null, 'paper');
  let y = r.y;
  for (let k = 0; k < 3; k++) text(c, k < d.stars ? '★' : '☆', r.x + r.w / 2 - 22 + k * 16, y, { color: k < d.stars ? PAL.brass2 : PAL.sage, scale: 2 });
  y += 22;
  const ok = d.results.filter((x) => x.ok).length;
  text(c, L(['{0} of {1} guests right · {2} wrong', '{0} av {1} gäster rätt · {2} fel'], ok, d.results.length, d.results.length - ok), r.x + r.w / 2, y, { align: 'c', color: PAL.ink }); y += 12;
  // gästerna i en rad: grönt = rätt, rött = fel, och vad de var
  const per = Math.min(10, d.results.length), sw = Math.floor(r.w / per);
  d.results.forEach((x, i) => {
    const gx = r.x + i * sw + Math.floor((sw - 14) / 2);
    rect(c, gx - 1, y - 1, 16, 18, x.ok ? PAL.crt2 : PAL.red);
    blit(c, photoSprite(x.g), gx, y, 1);
    text(c, x.g.rule ? '✗' : '✓', gx + 7, y + 18, { align: 'c', color: x.g.rule ? PAL.red : PAL.moss });
  });
  y += 30;
  text(c, L(['Wages tonight: {0}   ·   Saved: {1}', 'Lön i natt: {0}   ·   Sparat: {1}'], Math.max(0, d.pay) + (d.bonus || 0), S.pay), r.x + r.w / 2, y, { align: 'c', color: PAL.brass3 }); y += 14;
  if (d.bonus) { text(c, L(['Lake Wing Opening: +{0} wages', 'Sjöflygeln öppnar: +{0} i lön'], d.bonus), r.x + r.w / 2, y - 2, { align: 'c', color: PAL.red }); y += 12; }
  if (d.found) {
    panel(c, r.x, y - 2, r.w, 24, 'brass'); blit(c, lostSprite(d.found), r.x + 3, y, 2);
    text(c, L(['Found: {0}', 'Hittat: {0}'], L(LOST[d.found].name)), r.x + 26, y + 6, { color: PAL.ink });
    hit(r.x, y - 2, r.w, 24, () => G.show('lostitem', { k: d.found }));
    y += 26;
  }
  const s = STORY[d.n];
  if (s) { y += para(c, L(s[0]), r.x, y, r.w, { color: PAL.ink }) * LINE + 3; y += para(c, L(s[1]), r.x, y, r.w, { color: PAL.red }) * LINE + 6; }
  const by = r.y + r.h - 26;
  const nextOk = isLake(d.n) ? d.n < LAKE_LAST : d.n < LAST_NIGHT && d.n !== SECRET_NIGHT;
  button(c, r.x, by - 26, r.w, 22, L(['Equipment for your wages', 'Utrustning för lönen']), () => G.show('gear'), { kind: 'paper', icon: 'lamp' });
  if (nextOk) {
    button(c, r.x, by, Math.floor(r.w / 2) - 2, 24, L(['Lobby', 'Lobbyn']), () => { G.close(); goHome(); }, { kind: 'dark' });
    button(c, r.x + Math.floor(r.w / 2) + 2, by, Math.ceil(r.w / 2) - 2, 24, isLake(d.n) ? L(['Ice {0}', 'Is {0}'], lakeNo(d.n + 1)) : L(['Night {0}', 'Natt {0}'], d.n + 1), () => { G.close(); playNight(d.n + 1); }, { kind: 'brass', icon: lockedByPay(d.n + 1) ? 'lock' : 'moon' });
  } else button(c, r.x, by, r.w, 24, L(['Lobby', 'Lobbyn']), () => { G.close(); goHome(); }, { kind: 'brass' });
};
export function goHome() { quitNight(); G.go('home'); music('meny'); ambience('amb_natt'); }

M.dark = (c, d) => {
  const r = modal(c, 214, 170, L(['Darkness', 'Mörker']), null, 'metal');
  para(c, L(['The lights went out at {0}. You hid under the desk until dawn and listened to the knocking.', 'Ljuset slocknade kl. {0}. Du gömde dig under disken till gryningen och lyssnade på knackningarna.'], d.clock), r.x, r.y + 2, r.w, { color: PAL.pale });
  para(c, L(['Tip: use the lamp briefly, and lock the doors in the right order.', 'Tips: använd lampan kort, och lås dörrarna i rätt ordning.']), r.x, r.y + 56, r.w, { color: PAL.sage2 });
  button(c, r.x, r.y + r.h - 26, Math.floor(r.w / 2) - 2, 24, L(['Lobby', 'Lobbyn']), () => { G.close(); goHome(); }, { kind: 'dark' });
  button(c, r.x + Math.floor(r.w / 2) + 2, r.y + r.h - 26, Math.ceil(r.w / 2) - 2, 24, L(['Try again', 'Försök igen']), () => { G.close(); playNight(d.n); }, { kind: 'brass', icon: 'moon' });
};

M.pause = (c) => {
  const r = modal(c, 196, 132, L(['Paused', 'Paus']), G.close, 'metal');
  button(c, r.x, r.y + 2, r.w, 26, L(['Continue', 'Fortsätt']), G.close, { kind: 'brass', icon: 'play' });
  button(c, r.x, r.y + 34, r.w, 24, L(['Settings', 'Inställningar']), () => { G.modal = 'settings'; }, { kind: 'dark', icon: 'gear' });
  button(c, r.x, r.y + 64, r.w, 24, L(['Leave the desk', 'Lämna disken']), () => { G.close(); goHome(); }, { kind: 'red', icon: 'back' });
  para(c, L(['Leaving ends the night.', 'Lämnar du avslutas natten.']), r.x, r.y + 94, r.w, { color: PAL.sage, align: 'c' });
};

// butiken: de tre köpen överst, «Återställ köp» sist; förrådet (lönen) i en egen ruta
M.shop = (c, d) => {
  const iw = Math.min(236, V.cw - 8) - 14;
  const cardH = (k) => 22 + wrap(productWhat(k), iw - 16).length * LINE + 22;
  const foot = wrap(L(['One-time purchases – no subscriptions, no ads. Purchases follow your Apple account.', 'Engångsköp – inga prenumerationer, inga annonser. Köpen följer ditt Apple-konto.']), iw).length * LINE;
  const pitchH = d.pitch ? wrap(d.pitch, iw).length * LINE + 4 : 0;
  const listH = pitchH + ORDER.reduce((a, k) => a + cardH(k) + 6, 0);
  const r = modal(c, 236, listH + 28 + 25 + foot + 24, L(['The motel shop', 'Motellets butik']), G.close, 'metal');
  const fixedH = 28 + 25 + foot + 4, boxH = r.h - fixedH;
  // det markerade köpet rullas fram första gången rutan visas
  if (d.mark && !d.rolled) { d.rolled = true; let o = pitchH; for (const k of ORDER) { if (k === d.mark) break; o += cardH(k) + 6; } scrollTo('shop', Math.max(0, o - 4)); }
  const off = scroll(c, 'shop', r.x - 2, r.y, r.w + 4, boxH, listH);
  let y = r.y - off;
  if (d.pitch) { y += para(c, d.pitch, r.x, y, r.w, { color: PAL.brass0 }) * LINE + 4; }
  for (const k of ORDER) {
    const own = owns(k), big = k === 'guestbook' || k === 'lakewing', h = cardH(k), mark = d.mark === k;
    panel(c, r.x, y, r.w - 4, h, big ? 'brass' : 'paper');
    if (mark && Math.floor(G.t * 2) % 2) { rect(c, r.x - 1, y - 1, r.w - 2, 1, PAL.red0); rect(c, r.x - 1, y + h, r.w - 2, 1, PAL.red0); }
    icon(c, PRODUCTS[k].icon, r.x + 6, y + 6, PAL.ink, big ? PAL.brass0 : PAL.pale2);
    text(c, productName(k), r.x + 26, y + 8, { color: PAL.ink });
    if (PRODUCTS[k].isNew && !own) newTag(c, r.x + r.w - 4, y + 4, true);
    para(c, productWhat(k), r.x + 8, y + 22, r.w - 20, { color: big ? PAL.ink : PAL.moss });
    button(c, r.x + r.w - 80, y + h - 20, 70, 16, own ? L(['✓ Yours', '✓ Upplåst']) : priceText(k), async () => {
      if (own) return;
      const res = await buy(k);
      if (res === 'ok') { play('kop'); G.close(); G.show('reward', { icon: PRODUCTS[k].icon, title: productName(k), body: L(['Thank you! It is yours now.', 'Tack! Nu är den din.']) }); }
      else if (res === 'web') say1(L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']));
      else if (res === 'pending') say1(L(['Waiting for approval.', 'Väntar på godkännande.']));
      else if (res === 'error') say1(L(['Could not reach the App Store.', 'Kunde inte nå App Store.']), 'bad');
    }, { kind: own ? 'dark' : 'red', disabled: own });
    y += h + 6;
  }
  endScroll(c);
  y = r.y + boxH + 4;
  const hw = Math.floor(r.w / 2) - 2;
  button(c, r.x, y, hw, 22, L(['Equipment', 'Utrustning']), () => { G.modal = 'gear'; }, { kind: 'crt', icon: 'lamp' });
  button(c, r.x + hw + 4, y, hw, 22, L(['Decor', 'Dekor']), () => { G.modal = 'decor'; }, { kind: 'crt', icon: 'bell' });
  y += 28;
  button(c, r.x, y, r.w, 20, L(['Restore purchases', 'Återställ köp']), async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : n > 0 ? L(['Purchases restored.', 'Köpen är återställda.']) : L(['Nothing to restore.', 'Inget att återställa.'])); }, { kind: 'dark' });
  para(c, L(['One-time purchases – no subscriptions, no ads. Purchases follow your Apple account.', 'Engångsköp – inga prenumerationer, inga annonser. Köpen följer ditt Apple-konto.']), r.x, y + 25, r.w, { color: PAL.sage });
  void canBuy;
};
M.gear = (c) => {
  const iw = Math.min(232, V.cw - 8) - 14;
  const gh = (k) => Math.max(36, 18 + wrap(L(GEAR[k].what), iw - 84).length * LINE + 4);
  const r = modal(c, 232, 40 + GEAR_ORDER.reduce((a, k) => a + gh(k) + 4, 0), L(['Equipment', 'Utrustning']), G.close, 'metal');
  icon(c, 'key', r.x, r.y - 2, PAL.brass, PAL.brass2); text(c, L(['Wages saved: {0}', 'Sparad lön: {0}'], S.pay), r.x + 18, r.y + 2, { color: PAL.brass0 });
  let y = r.y + 16;
  for (const k of GEAR_ORDER) {
    const g = GEAR[k], own = hasGear(k);
    const h = gh(k);
    panel(c, r.x, y, r.w, h, 'paper');
    icon(c, g.icon, r.x + 4, y + 4, PAL.ink, PAL.pale2);
    text(c, L(g.name), r.x + 24, y + 5, { color: PAL.ink });
    para(c, L(g.what), r.x + 24, y + 16, r.w - 84, { color: PAL.moss });
    button(c, r.x + r.w - 56, y + Math.floor(h / 2) - 8, 52, 17, own ? '✓' : String(g.cost), () => { if (own) return; if (buyGear(k)) { play('mynt'); say1(L(['Bought: {0}', 'Köpt: {0}'], L(g.name)), 'good'); G.st8('utrustning'); } else say1(L(['Not enough wages yet.', 'Inte tillräckligt med lön än.'])); }, { kind: own ? 'dark' : S.pay >= g.cost ? 'brass' : 'dark', disabled: own, icon: own ? null : 'key' });
    y += h + 4;
  }
};

// dagens belöning: sju kort, ett per dag man spelar
M.gift = (c) => {
  const r = modal(c, 230, eventOn() ? 226 : 200, L(['Daily gift', 'Dagens gåva']), G.close, 'metal');
  const cw = Math.floor((r.w - 6) / 4), ready = giftReady(), cur = S.gift.i % 7;
  GIFTS.forEach((g, i) => {
    const x = r.x + (i % 4) * (cw + 2), y = r.y + Math.floor(i / 4) * 50 + 2, isCur = i === cur, done = i < cur;
    panel(c, x, y, cw - 2, 46, g.big ? 'brass' : isCur ? 'paper' : 'metal');
    text(c, L(['Day {0}', 'Dag {0}'], i + 1), x + (cw - 2) / 2, y + 4, { align: 'c', color: isCur || g.big ? PAL.ink : PAL.sage });
    icon(c, g.big ? 'star' : g.rare ? 'gift' : 'key', x + (cw - 2) / 2 - 8, y + 14, isCur || g.big ? PAL.ink : PAL.sage2, g.big ? PAL.brass0 : PAL.pale2);
    text(c, `+${g.pay}`, x + (cw - 2) / 2, y + 33, { align: 'c', color: isCur || g.big ? PAL.ink : PAL.pale2 });
    if (done) text(c, '✓', x + cw - 10, y + 2, { color: PAL.crt1 });
  });
  const sn = streakNow();
  para(c, sn > 0 ? L(['{0} days in a row: +{1}% wages on gifts. A missed day only resets the bonus.', '{0} dagar i rad: +{1} % lön på gåvorna. En missad dag nollar bara bonusen.'], sn, Math.min(100, sn * 10)) : L(['Play every day for a bonus. A missed day never takes what you have.', 'Spela varje dag för en bonus. En missad dag tar aldrig det du har.']), r.x, r.y + 106, r.w, { color: PAL.sage2 });
  if (eventOn()) button(c, r.x, r.y + r.h - 52, r.w, 22, eventGiftReady() ? L(['Lake Wing gift: +40', 'Sjöflygelns gåva: +40']) : L(['Lake Wing gift ✓', 'Sjöflygelns gåva ✓']), () => { const p = takeEventGift(); if (p) { play('gava'); G.st8('event_gava'); say1(L(['+{0} wages', '+{0} lön'], p), 'good'); } }, { kind: eventGiftReady() ? 'red' : 'dark', disabled: !eventGiftReady(), icon: 'star' });
  button(c, r.x, r.y + r.h - 26, r.w, 24, ready ? L(['Take today\'s gift', 'Ta dagens gåva']) : L(['Come back tomorrow', 'Kom tillbaka i morgon']), () => {
    const got = takeGift(); if (!got) return;
    play('gava'); G.st8('gava'); G.close();
    G.show('reward', { icon: 'key', title: L(['+{0} wages', '+{0} lön'], got.pay), body: got.bonus ? L(['Including a {0}% streak bonus.', 'Med {0} % svitbonus.'], got.bonus) : L(['Spend it on equipment at dawn.', 'Lägg den på utrustning vid gryningen.']) });
  }, { kind: ready ? 'brass' : 'dark', disabled: !ready, icon: 'gift' });
};

M.reward = (c, d) => {
  const r = modal(c, 200, 140, d.title || '', G.close, 'paper');
  glow(c, r.x + r.w / 2, r.y + 26, 26, PAL.brass, 1.4);
  for (let i = 0; i < 10; i++) { const a = G.t * 1.5 + i * 0.63, rr = 18 + (i % 3) * 5; rect(c, r.x + r.w / 2 + Math.cos(a) * rr, r.y + 26 + Math.sin(a) * rr * 0.6, 2, 2, i % 2 ? PAL.brass : PAL.red0); }
  icon(c, d.icon || 'star', r.x + r.w / 2 - 8, r.y + 18, PAL.ink, PAL.brass0);
  para(c, d.body || '', r.x, r.y + 50, r.w, { color: PAL.ink, align: 'c' });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Lovely', 'Härligt']), G.close, { kind: 'brass' });
};

// dagens gäst: resultatet och delningsbilden
M.daily = (c, d) => {
  const r = modal(c, 222, 230, L(['Daily guest', 'Dagens gäst']), null, 'paper');
  const human = !d.g.rule;
  rect(c, r.x + r.w / 2 - 29, r.y + 1, 58, 50, PAL.ink);
  c.save(); c.beginPath(); c.rect(r.x + r.w / 2 - 28, r.y + 2, 56, 48); c.clip(); blit(c, guestSprite(d.g, {}), r.x + r.w / 2 - 40, r.y - 10, 2); c.restore();
  let y = r.y + 56;
  text(c, d.ok ? L(['Right!', 'Rätt!']) : L(['Wrong …', 'Fel …']), r.x + r.w / 2, y, { align: 'c', color: d.ok ? PAL.moss : PAL.red, scale: 2 }); y += 22;
  y += para(c, human ? L(['{0} was a real guest.', '{0} var en riktig gäst.'], d.g.name) : L(['{0} was not human. The rule: {1}', '{0} var inte människa. Regeln: {1}'], d.g.name, L(RULES[d.g.rule].short)), r.x, y, r.w, { color: PAL.ink, align: 'c' }) * LINE + 4;
  const sn = streakNow();
  if (sn > 0) { icon(c, 'flame', r.x + r.w / 2 - 34, y - 2, PAL.red, PAL.brass); text(c, L(['{0} days in a row', '{0} dagar i rad'], sn), r.x + r.w / 2 - 16, y + 2, { color: PAL.ink }); }
  button(c, r.x, r.y + r.h - 52, r.w, 22, L(['Share: did you let them in?', 'Dela: släppte du in?']), () => G.share?.(d), { kind: 'crt', icon: 'share' });
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['Back to the lobby', 'Tillbaka till lobbyn']), () => { G.close(); goHome(); }, { kind: 'brass' });
};
M.dailydone = (c) => {
  const r = modal(c, 206, 120, L(['Daily guest', 'Dagens gäst']), G.close, 'paper');
  para(c, L(['You have already met today\'s guest. A new one arrives tomorrow – the same guest for everyone.', 'Du har redan träffat dagens gäst. En ny kommer i morgon – samma gäst för alla.']), r.x, r.y + 2, r.w, { color: PAL.ink });
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['OK', 'OK']), G.close, { kind: 'brass' });
};

// sluten: valet vid gryningen efter natt 20
M.choice = (c) => {
  const r = modal(c, 232, 290, L(['06:00 – Room 6 is calling', '06:00 – Rum 6 ringer']), null, 'metal');
  let y = r.y + para(c, L(['«It\'s over now. Choose.»', '«Nu är det över. Välj.»']), r.x, r.y, r.w, { color: PAL.crt0, align: 'c' }) * LINE + 6;
  const opts = [
    ['stay', L(['Stay at the desk', 'Stanna vid disken']), true, ''],
    ['room6', L(['Go up to room 6', 'Gå upp till rum 6']), true, ''],
    ['key', L(['Lock room 6 with the brass key', 'Lås rum 6 med mässingsnyckeln']), S.calls >= 8, L(['Answer room 6 on 8 nights', 'Svara rum 6 under 8 nätter'])],
    ['fog', L(['Open the windows to the lake', 'Öppna fönstren mot sjön']), perfectNights() >= 10, L(['10 perfect nights', '10 felfria nätter'])],
    ['leave', L(['Hang up the keys and leave', 'Häng upp nycklarna och gå']), true, ''],
  ];
  for (const [k, lab, ok, need] of opts) {
    button(c, r.x, y, r.w, 30, ok ? lab : `${lab}`, () => { if (!ok) { say1(L(['Locked: {0}', 'Låst: {0}'], need)); return; } G.close(); chooseEnding(k); }, { kind: ok ? (S.endings[k] ? 'paper' : 'brass') : 'dark', icon: ok ? (S.endings[k] ? 'check' : 'key') : 'lock' });
    if (!ok) text(c, need, r.x + r.w / 2, y + 31, { align: 'c', color: PAL.sage });
    y += ok ? 35 : 44;
  }
};
function chooseEnding(k) {
  const first = !S.endings[k];
  S.endings[k] = 1; persist();
  G.st8('slut_' + k);
  play('gryning');
  G.show('ending', { k, first });
}
M.ending = (c, d) => {
  const e = ENDINGS[d.k], r = modal(c, 226, 220, L(e.name), null, 'paper');
  para(c, L(e.text), r.x, r.y + 4, r.w, { color: PAL.ink });
  text(c, L(['Endings found: {0} / 5', 'Funna slut: {0} / 5'], Object.keys(S.endings).length), r.x + r.w / 2, r.y + r.h - 40, { align: 'c', color: PAL.brass3 });
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['The End', 'Slut']), () => {
    G.close();
    if (!d.again) { G.onEnding?.(d); if (!owns('secret') && Object.keys(S.endings).length === 1) G.show('shop', { mark: 'secret', pitch: L(['The archive has one more page: the owner\'s own night, 1961.', 'Arkivet har en sida till: ägarens egen natt, 1961.']) }); goHome(); }
  }, { kind: 'brass' });
};

// kompisar: sexsiffrig kod, vem som klarat en natt i dag
let fr = { list: null, t: 0, code: '' };
M.friends = (c) => {
  if (G.t - fr.t > 20 || !fr.list) { fr.t = G.t; vanner.lista().then((l) => { fr.list = l; }).catch(() => {}); if (!fr.list) fr.list = vanner.cachad() || { vanner: [] }; }
  const r = modal(c, 230, 320, L(['Friends', 'Vänner']), () => { fr.code = ''; G.close(); }, 'metal');
  const kod = vanner.kod();
  text(c, L(['Your code: {0}', 'Din kod: {0}'], kod ? kod.slice(0, 3) + ' ' + kod.slice(3) : '…'), r.x, r.y + 2, { color: PAL.brass0 });
  text(c, nick(), r.x, r.y + 14, { color: PAL.sage2 });
  iconButton(c, r.x + r.w - 20, r.y, 'more', () => { rollNick(); fr.t = -99; }, { size: 18 });
  button(c, r.x, r.y + 28, r.w, 22, L(['Invite a friend', 'Bjud in en vän']), () => G.invite?.(), { kind: 'brass', icon: 'share' });
  // knappsats för en väns kod (ingen textinmatning)
  let y = r.y + 56;
  rect(c, r.x, y, r.w, 16, PAL.crt3); text(c, fr.code.padEnd(6, '·'), r.x + r.w / 2, y + 4, { align: 'c', color: PAL.crt0 });
  y += 19;
  const kw = Math.floor(r.w / 6);
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '<', '+'].forEach((ch, i) => {
    const x = r.x + (i % 6) * kw, yy = y + Math.floor(i / 6) * 19;
    button(c, x, yy, kw - 2, 17, ch === '+' ? L(['Add', 'Lägg till']).slice(0, 4) : ch, async () => {
      if (ch === '<') { fr.code = fr.code.slice(0, -1); return; }
      if (ch === '+') { const res = await vanner.laggTill(fr.code); say1(res.ok ? L(['Friend added!', 'Vän tillagd!']) : res.fel === 'egen' ? L(['That is your own code.', 'Det är din egen kod.']) : res.fel === 'nat' ? L(['No connection right now.', 'Ingen kontakt just nu.']) : L(['No one has that code.', 'Ingen har den koden.']), res.ok ? 'good' : 'bad'); if (res.ok) { fr.code = ''; fr.t = -99; G.st8('van_tillagd'); } return; }
      if (fr.code.length < 6) fr.code += ch;
    }, { kind: ch === '+' ? 'crt' : 'dark', quiet: false });
  });
  y += 42;
  const list = fr.list?.vanner || [];
  if (!list.length) para(c, L(['No friends yet. Share your code – you will see who survived a night today.', 'Inga vänner än. Dela din kod – du ser vem som klarat en natt i dag.']), r.x, y, r.w, { color: PAL.sage });
  const off = scroll(c, 'friends', r.x, y, r.w, r.y + r.h - y, list.length * 26);
  list.forEach((f, i) => {
    const yy = y + i * 26 - off;
    panel(c, r.x, yy, r.w - 4, 23, 'paper');
    if (f.inne) rect(c, r.x + 5, yy + 9, 4, 4, PAL.crt1);
    text(c, f.namn || '?', r.x + 13, yy + 3, { color: PAL.ink });
    text(c, f.idag ? L(['Night {0} today, {1} mistakes', 'Natt {0} i dag, {1} fel'], f.idag.tips, f.idag.ledtradar) : L(['Up to night {0}', 'Upp till natt {0}'], f.rang || 1), r.x + 13, yy + 12, { color: PAL.moss });
    if (f.streak > 1) text(c, `${f.streak}`, r.x + r.w - 14, yy + 7, { align: 'r', color: PAL.red });
  });
  endScroll(c);
};

const toggle = (c, x, y, w, label, on, fn, ic) => {
  hit(x, y, w, 20, fn);
  panel(c, x, y, w, 20, 'paper');
  icon(c, ic, x + 3, y + 2, PAL.ink, PAL.pale2);
  text(c, label, x + 22, y + 6, { color: PAL.ink });
  rect(c, x + w - 30, y + 5, 24, 10, PAL.ink); rect(c, x + w - 29, y + 6, 22, 8, on ? PAL.crt2 : PAL.d3); rect(c, on ? x + w - 17 : x + w - 29, y + 6, 10, 8, on ? PAL.crt0 : PAL.sage);
};
// språkvalet: 15 språk i två spalter; byter direkt och går tillbaka till inställningarna
M.lang = (c) => {
  const r = modal(c, 232, 252, L(['Language', 'Språk']), () => { G.modal = 'settings'; }, 'metal');
  const w = Math.floor((r.w - 4) / 2);
  LANGS.forEach(([id, namn], i) => {
    const x = r.x + (i % 2) * (w + 4), y = r.y + Math.floor(i / 2) * 25;
    button(c, x, y, w, 22, namn, async () => { await setLang(id); G.modal = 'settings'; }, { kind: id === LANG ? 'brass' : 'dark' });
  });
};
M.settings = (c) => {
  const r = modal(c, 232, gcAvailable() ? 385 : 360, L(['Settings', 'Inställningar']), G.close, 'metal');
  let y = r.y;
  toggle(c, r.x, y, r.w, L(['Music', 'Musik']), musicOn(), () => setMusic(!musicOn()), 'music'); y += 23;
  toggle(c, r.x, y, r.w, L(['Sound', 'Ljud']), soundOn(), () => setSfx(!soundOn()), 'sound'); y += 23;
  toggle(c, r.x, y, r.w, L(['Reminders', 'Påminnelser']), notisOn(), () => setNotis(!notisOn()), 'bell'); y += 23;
  button(c, r.x, y, r.w, 22, `${L(['Language', 'Språk'])}: ${langName()}`, () => { G.modal = 'lang'; }, { kind: 'dark', icon: 'info' }); y += 27;
  const b = (label, ic, fn, kind = 'dark') => { button(c, r.x, y, r.w, 22, label, fn, { kind, icon: ic }); y += 25; };
  b(L(['Show the guide', 'Visa guiden']), 'info', () => { G.close(); quitNight(); startNight(1, { guide: true }); }, 'brass');
  if (gcAvailable()) b('Game Center', 'trophy', async () => { if ((await gcShow()) === 'login') say1(L(['Sign in to Game Center in the iPhone Settings.', 'Logga in i Game Center under Inställningar på iPhonen.'])); }, 'crt');
  b(L(['More games from 8bitcat', 'Fler spel från 8bitcat']), 'more', () => { G.modal = 'more'; G.st8('fler_spel'); }, 'crt');
  b(L(['Restore purchases', 'Återställ köp']), 'shop', async () => { const n = await restore(); say1(n === 'web' ? L(['Purchases are made in the iPhone app.', 'Köp görs i iPhone-appen.']) : n === 'error' ? L(['Could not reach the App Store.', 'Kunde inte nå App Store.']) : n > 0 ? L(['Purchases restored.', 'Köpen är återställda.']) : L(['Nothing to restore.', 'Inget att återställa.'])); });
  b(L(['Rate the game', 'Betygsätt spelet']), 'star', () => openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`));
  b(L(['Reset my friend code', 'Nollställ min vänkod']), 'friends', async () => {
    if (G.resetAsk !== Math.floor(G.t / 8)) { G.resetAsk = Math.floor(G.t / 8); say1(L(['Tap again to erase your code and friends from the server.', 'Tryck igen för att radera din kod och dina vänner från servern.'])); return; }
    const q = await vanner.nollstall(); G.resetAsk = null;
    say1(q.ok ? L(['Erased. You have a new code.', 'Raderat. Du har fått en ny kod.']) : L(['Could not reach the server. Try again later.', 'Kunde inte nå servern. Försök igen senare.']), q.ok ? 'good' : 'bad');
  });
  b(L(['Privacy', 'Integritet']), 'info', () => openUrl(WEB + 'privacy.html'));
  b(L(['Support', 'Support']), 'info', () => openUrl(WEB + 'support.html'));
  text(c, `Hollowmere ${VERSION}${G.appinfo ? ' · ' + G.appinfo : ''} · 8bitcat`, r.x + r.w / 2, r.y + r.h - 9, { align: 'c', color: PAL.sage });
};

// «Fler spel»: listan från appar.8bitcat.io via flerspel8.js (bara våra spel som är ute, på spelarens land, utan appen
// själv, Apples namn och ikoner). Utan nät: den sparade listan, annars reserven MORE med appens egna ikoner.
const moreReserv = () => MORE.filter((g) => !g.bara || g.bara === LANG).map((g) => ({ id: g.id, namn: g[LANG] || g.en || g.sv, ikon: `img/more/${g.id}.jpg`, url: `https://apps.apple.com/app/id${g.id}?pt=129555837&ct=hollowmere-flerspel&mt=8` }));
let moreList = null, moreLaddar = false;
function moreLista() {
  if (!moreLaddar) {
    moreLaddar = true;
    const f = window.flerspel8;
    if (f?.hamta) f.hamta({ app: 'hollowmere', bundle: 'io.eightbitcat.hollowmere', reserv: moreReserv() }).then((l) => { moreList = l; }, () => { moreList = moreReserv(); });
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
    i.onerror = () => { if (!reserv) { reserv = true; i.src = `img/more/${id}.jpg`; } };   // utan nät: appens egen ikon om den finns
    i.src = g.ikon || `img/more/${id}.jpg`;
  }
  return moreIcons[id];
}
M.more = (c) => {
  const r = modal(c, 236, 330, L(['More games', 'Fler spel']), G.close, 'metal');
  const list = moreLista();
  const y0 = r.y + para(c, L(['Other games and apps from 8bitcat. A tap opens the App Store.', 'Andra spel och appar från 8bitcat. Ett tryck öppnar App Store.']), r.x, r.y, r.w, { color: PAL.sage2 }) * LINE + 3;
  const rowH = 38, off = scroll(c, 'more', r.x, y0, r.w, r.y + r.h - y0, list.length * rowH);
  list.forEach((g, i) => {
    const yy = y0 + i * rowH - off;
    if (yy < y0 - rowH || yy > r.y + r.h) return;
    panel(c, r.x, yy, r.w - 4, rowH - 3, 'paper');
    const im = moreIcon(g);
    rect(c, r.x + 3, yy + 2, 30, 30, PAL.ink);
    if (im) { c.save(); c.imageSmoothingEnabled = true; c.drawImage(im, r.x + 4, yy + 3, 28, 28); c.restore(); }
    para(c, g.namn, r.x + 38, yy + 6, r.w - 64, { color: PAL.ink });
    icon(c, 'play', r.x + r.w - 24, yy + 9, PAL.ink, PAL.brass);
    hit(r.x, yy, r.w - 4, rowH - 3, () => { G.st8('fler_spel_tryck'); openUrl(g.url || `https://apps.apple.com/app/id${g.id}`); });
  });
  endScroll(c);
};

// spelets egen ruta före Apples fråga om notiser (efter första klarade natten)
M.notis = (c) => {
  const r = modal(c, 214, 170, L(['The bell will ring', 'Klockan kommer att ringa']), null, 'paper');
  icon(c, 'bell', r.x + r.w / 2 - 8, r.y, PAL.ink, PAL.brass);
  para(c, L(['You survived your first night. Shall I ring when the next guest is waiting?', 'Du klarade din första natt. Ska jag ringa när nästa gäst väntar?']), r.x, r.y + 20, r.w, { color: PAL.ink, align: 'c' });
  para(c, L(['At most one reminder a day. You can turn it off in the settings.', 'Högst en påminnelse om dagen. Du kan stänga av det i inställningarna.']), r.x, r.y + 64, r.w, { color: PAL.moss, align: 'c' });
  button(c, r.x, r.y + r.h - 50, r.w, 24, L(['Yes, ring the bell', 'Ja, ring på klockan']), () => { G.close(); askOnce(); }, { kind: 'brass', icon: 'bell' });
  button(c, r.x + 30, r.y + r.h - 22, r.w - 60, 20, L(['Not now', 'Inte nu']), () => { declineAsk(); G.close(); }, { kind: 'paper' });
};
// ---------- 1.1: Sjöflygeln, registret, hittegodset, dekoren, uppdragen, händelsen, nyheterna ----------
M.lakeopen = (c, d) => {
  const r = modal(c, 222, 158, L(['The Lake Wing', 'Sjöflygeln']), G.close, 'paper');
  rect(c, r.x, r.y, r.w, 40, '#1c3036'); rect(c, r.x, r.y + 28, r.w, 12, '#9fc4cc');
  for (let i = 0; i < 18; i++) rect(c, r.x + ((i * 37 + Math.floor(G.t * 5) * 3) % r.w), r.y + ((i * 13 + G.t * 9) % 28), 1, 1, PAL.white);
  newTag(c, r.x + 4, r.y + 4);
  let y = r.y + 46;
  y += para(c, L(['A new wing has opened by the frozen lake: 8 nights, 6 new rules and stranger guests.', 'En ny flygel har öppnat vid den frusna sjön: 8 nätter, 6 nya regler och konstigare gäster.']), r.x, y, r.w, { color: PAL.ink }) * LINE + 4;
  para(c, d.locked ? L(['It opens after night 7.', 'Den öppnar efter natt 7.']) : L(['The first night is free.', 'Första natten är gratis.']), r.x, y, r.w, { color: PAL.red });
  button(c, r.x, r.y + r.h - 26, r.w, 24, d.locked ? L(['OK', 'OK']) : L(['Go to the Lake Wing', 'Gå till Sjöflygeln']), () => { G.close(); if (!d.locked) playLake(); }, { kind: 'brass', icon: d.locked ? 'check' : 'moon' });
};
M.whatsnew = (c) => {
  const r = modal(c, 226, 46 + WHATS_NEW.lines.reduce((a, ln) => a + wrap(L(ln), Math.min(226, V.cw - 8) - 24).length * LINE + 5, 0), L(WHATS_NEW.title), null, 'paper');
  let y = r.y + 2;
  for (const ln of WHATS_NEW.lines) { text(c, '•', r.x + 2, y, { color: PAL.red }); y += para(c, L(ln), r.x + 10, y, r.w - 10, { color: PAL.ink }) * LINE + 5; }
  button(c, r.x, r.y + r.h - 26, r.w, 24, L(['Lovely', 'Härligt']), () => { G.close(); if (lakeOpen()) G.show('lakeopen', {}); }, { kind: 'brass' });
};
M.missions = (c) => {
  if (!S.seen.missions) { S.seen.missions = 1; persist(); }
  const m = missions(), r = modal(c, 226, 40 + m.list.length * 40 + 14, L(['Today\'s tasks', 'Dagens uppdrag']), G.close, 'metal');
  let y = r.y;
  m.list.forEach((x, i) => {
    const done = x.got >= x.n;
    panel(c, r.x, y, r.w, 36, x.claimed ? 'metal' : 'paper');
    para(c, L(MISSIONS[x.k].t, x.n), r.x + 6, y + 4, r.w - 70, { color: x.claimed ? PAL.sage : PAL.ink });
    rect(c, r.x + 6, y + 27, r.w - 76, 4, PAL.d3); rect(c, r.x + 6, y + 27, Math.round((r.w - 76) * x.got / x.n), 4, done ? PAL.crt1 : PAL.brass);
    button(c, r.x + r.w - 62, y + 9, 56, 18, x.claimed ? '✓' : done ? `+${MISSION_PAY}` : `${x.got}/${x.n}`, () => { const p = claimMission(i); if (p) { play('mynt'); G.st8('uppdrag_hamtat'); say1(L(['+{0} wages', '+{0} lön'], p), 'good'); } }, { kind: x.claimed ? 'dark' : done ? 'brass' : 'dark', disabled: !done || x.claimed, icon: done && !x.claimed ? 'key' : null });
    y += 40;
  });
  para(c, m.bonus ? L(['All three done today. New tasks tomorrow.', 'Alla tre klara i dag. Nya uppdrag i morgon.']) : L(['All three: +{0} extra. New tasks every day.', 'Alla tre: +{0} extra. Nya uppdrag varje dag.'], MISSION_BONUS), r.x, y + 2, r.w, { color: PAL.sage2 });
};
M.regentry = (c, d) => {
  const k = d.k, has = !!S.reg[k], g = regGuest(k);
  const r = modal(c, 214, 190, has ? L(REGISTER[k]) : '???', G.close, 'paper');
  rect(c, r.x + r.w / 2 - 41, r.y, 82, 82, PAL.ink);
  c.save(); c.beginPath(); c.rect(r.x + r.w / 2 - 40, r.y + 1, 80, 80); c.clip();
  blit(c, has ? guestSprite(g, { glow: k === 'glow' }) : silhouette(g, PAL.d3), r.x + r.w / 2 - 40, r.y + 1 - (g.look.hy > 0 ? 6 : -14), 2);
  c.restore();
  let y = r.y + 88;
  if (has) { y += para(c, L(['Broke the rule: {0}', 'Bröt mot regeln: {0}'], L(RULES[k].short)), r.x, y, r.w, { color: PAL.red, align: 'c' }) * LINE + 3; para(c, L(['Unmasked {0} times.', 'Avslöjad {0} gånger.'], S.reg[k]), r.x, y, r.w, { color: PAL.moss, align: 'c' }); }
  else para(c, L(['Not unmasked yet. Say No Vacancy to one that breaks: {0}', 'Inte avslöjad än. Säg Fullt till en som bryter mot: {0}'], L(RULES[k].short)), r.x, y, r.w, { color: PAL.moss, align: 'c' });
};
M.lostitem = (c, d) => {
  const it = LOST[d.k], r = modal(c, 200, 150, L(it.name), G.close, 'paper');
  glow(c, r.x + r.w / 2, r.y + 22, 24, PAL.brass, 1.2);
  blit(c, lostSprite(d.k), r.x + r.w / 2 - 20, r.y + 2, 4);
  para(c, L(it.what), r.x, r.y + 50, r.w, { color: PAL.ink, align: 'c' });
  if (d.complete) para(c, L(['Lost & Found complete! The Lake bell and +{0} wages are yours.', 'Hittegodset är komplett! Sjöklockan och +{0} i lön är dina.'], LOST_REWARD), r.x, r.y + 72, r.w, { color: PAL.red, align: 'c' });
  else text(c, L(['Lost & Found: {0}/{1}', 'Hittegods: {0}/{1}'], lostCount(), LOST_ORDER.length), r.x + r.w / 2, r.y + 78, { align: 'c', color: PAL.moss });
  button(c, r.x + 30, r.y + r.h - 24, r.w - 60, 22, L(['Keep it', 'Behåll den']), G.close, { kind: 'brass' });
};
M.decor = (c) => {
  const r = modal(c, 232, 40 + DECOR_ORDER.length * 26, L(['Desk decor', 'Dekor vid disken']), G.close, 'metal');
  icon(c, 'key', r.x, r.y - 2, PAL.brass, PAL.brass2); text(c, L(['Wages saved: {0}', 'Sparad lön: {0}'], S.pay), r.x + 18, r.y + 2, { color: PAL.brass0 });
  let y = r.y + 16;
  for (const k of DECOR_ORDER) {
    const dd = DECOR[k], own = hasDecor(k), on = S.decor[dd.kind] === k || (!DECOR[S.decor[dd.kind]] && dd.cost === 0 && S.decor[dd.kind] == null);
    panel(c, r.x, y, r.w, 23, on ? 'brass' : 'paper');
    if (dd.kind === 'bell') { rect(c, r.x + 5, y + 6, 12, 9, dd.c[0]); rect(c, r.x + 7, y + 7, 4, 2, dd.c[1]); rect(c, r.x + 4, y + 15, 14, 2, dd.c[2]); }
    else { rect(c, r.x + 4, y + 4, 14, 15, dd.c[0]); for (let xx = r.x + 6; xx < r.x + 18; xx += 4) rect(c, xx, y + 4, 1, 15, dd.c[1]); }
    text(c, L(dd.name), r.x + 24, y + 8, { color: PAL.ink });
    const lab = on ? L(['In use', 'Används']) : own ? L(['Use', 'Använd']) : dd.prize ? L(['Prize', 'Pris']) : dd.iap ? productName(dd.iap).split(' ')[0] : String(dd.cost);
    button(c, r.x + r.w - 66, y + 3, 62, 17, lab, () => {
      if (on) return;
      if (own) { useDecor(k); play('lampa'); return; }
      if (dd.prize) { say1(L(['Find all 12 things in Lost & Found.', 'Hitta alla 12 saker i hittegodset.'])); return; }
      if (dd.iap) { G.modal = 'shop'; G.mdata = { mark: dd.iap }; return; }
      if (buyDecor(k)) { play('mynt'); G.st8('dekor'); say1(L(['Bought: {0}', 'Köpt: {0}'], L(dd.name)), 'good'); } else say1(L(['Not enough wages yet.', 'Inte tillräckligt med lön än.']));
    }, { kind: on ? 'dark' : own ? 'crt' : dd.cost && S.pay >= dd.cost ? 'brass' : 'dark', disabled: on, icon: !own && dd.cost ? 'key' : null });
    y += 26;
  }
};
M.event = (c) => {
  const r = modal(c, 222, 140, L(EVENT.name), G.close, 'paper');
  rect(c, r.x, r.y, r.w, 30, '#1c3036'); rect(c, r.x, r.y + 22, r.w, 8, '#9fc4cc');
  for (let i = 0; i < 14; i++) rect(c, r.x + ((i * 41 + Math.floor(G.t * 4) * 3) % r.w), r.y + ((i * 11 + G.t * 8) % 20), 1, 1, PAL.white);
  let y = r.y + 36;
  y += para(c, L(EVENT.text), r.x, y, r.w, { color: PAL.ink }) * LINE + 4;
  text(c, L(['{0} – {1}', '{0} – {1}'], EVENT.from, EVENT.to), r.x + r.w / 2, y, { align: 'c', color: PAL.moss });
  const hw = Math.floor(r.w / 2) - 2;
  button(c, r.x, r.y + r.h - 26, hw, 24, eventGiftReady() ? L(['Gift +40', 'Gåva +40']) : L(['Gift ✓', 'Gåva ✓']), () => { const p = takeEventGift(); if (p) { play('gava'); say1(L(['+{0} wages', '+{0} lön'], p), 'good'); } }, { kind: eventGiftReady() ? 'red' : 'dark', disabled: !eventGiftReady(), icon: 'gift' });
  button(c, r.x + hw + 4, r.y + r.h - 26, hw, 24, L(['Lake Wing', 'Sjöflygeln']), () => { G.close(); playLake(); }, { kind: 'brass', icon: 'moon' });
};
export { N, radio, RULE_NIGHT, textW, wrap, rain, sprite, rows, GW };
