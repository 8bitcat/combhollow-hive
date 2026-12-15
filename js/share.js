// Delningsbilden för dagens gäst: «Släppte du in hen?» – visar gästen men inte svaret, så att den inte förstör för någon.
// I appen delas bilden med iOS delningsruta (Filesystem + Share); på webben med navigator.share eller som nedladdning.
import { PAL, rect, blit, glow, fog } from './gfx.js';
import { text } from './font.js';
import { L } from './i18n.js';
import { guestSprite } from './guests.js';
import { streakNow, today } from './state.js';
import { APP_STORE_ID } from './config.js';

export function shareText(d) {
  return L(['Combhollow Hive – daily guest {0}\nDid you let them in?\n{1}', 'Combhollow Hive – dagens gäst {0}\nSläppte du in hen?\n{1}'], today(), d.ok ? '🗝️✓' : '🗝️✗') + `\nhttps://apps.apple.com/app/id${APP_STORE_ID}`;
}
export function shareCanvas(d) {
  const W = 216, H = 216, k = document.createElement('canvas'); k.width = W; k.height = H;
  const c = k.getContext('2d'); c.imageSmoothingEnabled = false;
  rect(c, 0, 0, W, H, PAL.ink);
  for (let x = 3; x < W; x += 7) rect(c, x, 0, 1, H, PAL.d2);
  fog(c, 0, 40, W, 140, 3.3, 0.3);
  glow(c, W / 2, 100, 60, PAL.pale, 1.2);
  blit(c, guestSprite(d.g, {}), W / 2 - 40, 30, 2);
  rect(c, 0, 150, W, 66, '#3a2c22'); rect(c, 0, 150, W, 2, PAL.brass);
  text(c, 'COMBHOLLOW HIVE', W / 2, 10, { align: 'c', scale: 2, color: PAL.pale, outline: PAL.ink });
  text(c, L(['Did you let them in?', 'Släppte du in hen?']), W / 2, 162, { align: 'c', color: PAL.white, scale: 1, outline: PAL.ink });
  text(c, d.ok ? L(['I got it right.', 'Jag gjorde rätt.']) : L(['I got it wrong …', 'Jag gjorde fel …']), W / 2, 178, { align: 'c', color: d.ok ? PAL.crt0 : PAL.red0, outline: PAL.ink });
  const sn = streakNow();
  if (sn > 1) text(c, L(['{0} nights in a row', '{0} nätter i rad'], sn), W / 2, 196, { align: 'c', color: PAL.brass, outline: PAL.ink });
  const big = document.createElement('canvas'); big.width = W * 5; big.height = H * 5;
  const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(k, 0, 0, W * 5, H * 5);
  return big;
}
export async function shareDaily(d) {
  const cv = shareCanvas(d), msg = shareText(d);
  try { window.stats8?.h('dela'); } catch { /* ok */ }
  const P = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
  try {
    if (P?.Filesystem && P?.Share) {
      const data = cv.toDataURL('image/png').split(',')[1];
      const f = await P.Filesystem.writeFile({ path: 'combhollow-guest.png', data, directory: 'CACHE' });
      await P.Share.share({ text: msg, files: [f.uri] });
      return true;
    }
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    const file = new File([blob], 'combhollow-guest.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ text: msg, files: [file] }); return true; }
    if (navigator.share) { await navigator.share({ text: msg }); return true; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'combhollow-guest.png'; a.click();
    return true;
  } catch { return false; }
}
// «Bjud in en vän»: koden står i texten och länken är appens riktiga App Store-sida (flerspel8.dela), aldrig vår server
// eller en webbsida. Kompisen skriver in koden under Kompisar.
export async function shareInvite(code) {
  const msg = L(['Take the night shift with me at Combhollow Hive Motel! My porter code: {0}', 'Ta nattskiftet med mig på Combhollow Hive Motel! Min portierkod: {0}'], code);
  try { return (await window.flerspel8.dela({ id: APP_STORE_ID, text: msg, titel: 'Combhollow Hive Motel: Night Desk' })) !== 'avbruten'; } catch { return false; }
}
