// Game Center (s7, rapporten 18 dec): två topplistor – bästa årets honung och kupans storlek (färdiga celler).
// Bara i iPhone-appen (pluginet GameCenter i ios-linux/mall/GameCenterPlugin.swift); på webben gör allt ingenting.
// Id:na måste vara samma som TOPPLISTOR i app/tools/asc-gamecenter.mjs. Byt aldrig namn på dem.
export const LB = { honey: 'combhollow.lb.year_honey', hive: 'combhollow.lb.hive_size' };
const plugin = () => (window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.GameCenter : null);
let inne = false, sist = {};
export async function gcStart() {
  const p = plugin(); if (!p) return false;
  try { inne = !!(await p.signIn())?.inloggad; } catch { inne = false; }
  return inne;
}
export const gcFinns = () => !!plugin();
// skickar bara när värdet har ökat sedan förra gången (BEST_SCORE hos Apple)
export async function gcPoang(k, v) {
  const p = plugin(); v = Math.floor(v || 0);
  if (!p || !inne || !(v > 0) || v <= (sist[k] || 0)) return;
  try { if ((await p.submitScore({ leaderboardId: LB[k], score: v }))?.ok) sist[k] = v; } catch { /* nästa gång */ }
}
export async function gcVisa() {
  const p = plugin(); if (!p) return 'web';
  try { const r = await p.show(); if (r?.inloggning) inne = false; return r?.ok ? 'ok' : 'utloggad'; } catch { return 'fel'; }
}
