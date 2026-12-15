// Game Center (bonusregel 12): prestationer och topplistor. Pluginet är vårt eget (ios-linux/mall/GameCenterPlugin.swift,
// jsName GameCenter, samma som Imperium). Id:na skapas i App Store Connect med app/tools/asc-gamecenter.mjs och måste
// vara samma här. Inloggningen är tyst, spelet väntar aldrig på Game Center, och utan inloggning händer ingenting.
// En prestation rapporteras en gång, en topplista bara när resultatet blivit bättre.
import { S, perfectNights, regCount, lostCount } from './state.js';
import { LAST_NIGHT, LAKE_FIRST, LAKE_LAST, REGISTER_ORDER, LOST_ORDER, ENDING_ORDER, SECRET_NIGHT } from './data.js';

const native = () => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } };
const GC = () => (native() ? window.Capacitor?.Plugins?.GameCenter || null : null) || window.__gcTest || null;
const KEY = 'combhollow.gc';
const A = (x) => 'combhollow.ach.' + x, T = (x) => 'combhollow.lb.' + x;
let mem; try { mem = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { mem = {}; }
mem.done ||= []; mem.best ||= {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* fullt */ } };
let inne = false, busy = false;

export const gcAvailable = () => !!GC();

// läget just nu: vilka prestationer som är klara och vad topplistorna ska ha
export function gcState() {
  const done = [], score = {};
  const lakeStars = Array.from({ length: LAKE_LAST - LAKE_FIRST + 1 }, (_, i) => S.best[LAKE_FIRST + i] || 0).reduce((a, b) => a + b, 0);
  if (S.done[1]) done.push(A('first_night'));
  if (S.done[7]) done.push(A('night_7'));
  if (S.done[LAST_NIGHT]) done.push(A('night_20'));
  if (ENDING_ORDER.every((k) => S.endings[k])) done.push(A('all_endings'));
  if (S.done[SECRET_NIGHT]) done.push(A('secret_night'));
  if (S.done[LAKE_FIRST]) done.push(A('lake_open'));
  if (S.done[LAKE_LAST]) done.push(A('lake_done'));
  if (regCount() >= 10) done.push(A('register_10'));
  if (REGISTER_ORDER.every((k) => S.reg[k])) done.push(A('register_all'));
  if (LOST_ORDER.every((k) => S.lost[k])) done.push(A('lost_found'));
  if ((S.streak?.best || 0) >= 7) done.push(A('streak_7'));
  score[T('perfect_nights')] = perfectNights();
  score[T('lake_stars')] = lakeStars;
  score[T('register')] = regCount();
  void lostCount;
  return { done, score };
}

export async function gcCheck() {
  const g = GC();
  if (!g || !inne || busy) return;
  busy = true;
  try {
    const { done, score } = gcState();
    for (const id of done) {
      if (mem.done.includes(id)) continue;
      const r = await g.reportAchievement({ id, percent: 100 }).catch(() => null);
      if (r?.ok) { mem.done.push(id); save(); }
    }
    for (const [id, v] of Object.entries(score)) {
      if (!(v > (mem.best[id] | 0))) continue;
      const r = await g.submitScore({ leaderboardId: id, score: v }).catch(() => null);
      if (r?.ok) { mem.best[id] = v; save(); }
    }
  } finally { busy = false; }
}

async function signIn() { const g = GC(); if (!g) return; try { inne = !!(await g.signIn())?.inloggad; } catch { inne = false; } }

// → 'ok' | 'login' (spelaren måste logga in i Inställningar) | 'none'
export async function gcShow() {
  const g = GC();
  if (!g) return 'none';
  let r = null;
  try { r = await g.show(); } catch { r = null; }
  setTimeout(() => signIn().then(gcCheck), 4000);
  return r?.ok === false && r?.inloggad === false ? 'login' : 'ok';
}

export function gcStart() {
  if (!GC()) return;
  setTimeout(() => signIn().then(gcCheck), 1500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !inne) signIn().then(gcCheck); });
}
