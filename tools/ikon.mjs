// Appikonen och startbilden, ritade med spelets egna figurer (js/art.js, ARK-kitet) och förstorade med heltal utan
// utjämning (Drömgården-stilen). Ikonen: 32×32 bildpunkter × 32 = 1024, utan alfa. Startbilden: 2732×2732.
//   node tools/ikon.mjs  → assets/ui/appicon.png, AppIcon.appiconset/AppIcon-512@2x.png, Splash.imageset/*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';

const PORT = 9800 + (process.pid % 150);
const srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage();
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 404, body: '' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en`);
await pg.waitForFunction(() => window.__ch?.ready);
const ut = await pg.evaluate(async () => {
  const A = await import('/js/art.js'), Gx = await import('/js/gfx.js');
  const big = (src, k, bg) => { const o = document.createElement('canvas'); o.width = src.width * k; o.height = src.height * k; const x = o.getContext('2d'); x.imageSmoothingEnabled = false; if (bg) { x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); } x.drawImage(src, 0, 0, o.width, o.height); return o.toDataURL('image/png'); };
  // ---- ikonen 32×32 ----
  const P = new window.ARK.Pix(32, 32), C = (h) => parseInt(h.slice(1), 16);
  P.rect(0, 0, 32, 32, C('#7fb069'));
  // en vaxkaka i bakgrunden: ljusa sexkanter i mönster
  for (let gy = -1; gy < 6; gy++) for (let gx = -1; gx < 6; gx++) {
    const ox = gx * 7, oy = gy * 8 + (gx & 1) * 4;
    P.rect(ox + 2, oy, 4, 1, C('#96c47e')); P.rect(ox + 1, oy + 1, 1, 5, C('#96c47e')); P.rect(ox + 6, oy + 1, 1, 5, C('#6a9a57')); P.rect(ox + 2, oy + 6, 4, 1, C('#6a9a57'));
  }
  const ic = P.canvas();
  const c = ic.getContext('2d'); c.imageSmoothingEnabled = false;
  // stor honungscell i mitten och drottningen på den
  const cell = A.cellIcon('HO', 3, false);
  Gx.shadow(c, 16, 28, 10, 2, 0.35);
  c.drawImage(cell, 5, 9);
  const q = A.queenSprite(0);
  c.drawImage(q, 8, 0);
  // ---- startbilden: mörk bark med samma motiv i mitten ----
  const S = document.createElement('canvas'); S.width = 2732; S.height = 2732; const s = S.getContext('2d'); s.imageSmoothingEnabled = false;
  s.fillStyle = '#3a2414'; s.fillRect(0, 0, 2732, 2732);
  const k = 20, w = 32 * k; s.drawImage(ic, (2732 - w) / 2, (2732 - w) / 2 - 60, w, w);
  return { ikon: big(ic, 32, '#7fb069'), splash: S.toDataURL('image/png') };
});
const spara = (fil, url) => { fs.mkdirSync(fil.replace(/[\\/][^\\/]+$/, ''), { recursive: true }); fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64')); console.log('✓', fil); };
spara('assets/ui/appicon.png', ut.ikon);
spara('app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', ut.ikon);
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) spara('app/ios/App/App/Assets.xcassets/Splash.imageset/' + f, ut.splash);
await br.close(); srv.close();
