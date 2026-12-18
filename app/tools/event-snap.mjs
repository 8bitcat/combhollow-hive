// Bilderna till In-App Event (s6, rapporten 18 dec): eventkortet 1920×1080 och detaljsidan 1080×1920, ritade med spelets
// egen grafik (js/art.js) i 320×180 / 180×320 bildpunkter och förstorade ×6 utan utjämning. Ingen text i bilderna (Apple).
//   node app/tools/event-snap.mjs lindblom      → app/store/event/lindblom/kort.jpg och sida.jpg
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(ROOT + '/');
const { chromium } = require('playwright');
const { startServer } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/serve.mjs');
const id = process.argv[2] || 'lindblom';
const UT = path.join(ROOT, 'app', 'store', 'event', id);
fs.mkdirSync(UT, { recursive: true });
const PORT = 9700 + Math.floor(Math.random() * 200);
const srv = await startServer(PORT);
const br = await chromium.launch({ args: ['--use-angle=d3d11'] });
const pg = await br.newPage({ viewport: { width: 390, height: 844 } });
await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en&event=${id}`);
await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 20000 });
for (const [namn, W, H] of [['kort', 320, 180], ['sida', 180, 320]]) {
  const url = await pg.evaluate(async ([W, H]) => {
    const A = await import('/js/art.js'), X = window.ARK;
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    // vinterlandskap med blommande lindar: snö på marken, gröna kronor fulla av ljusgula blommor och bin runt dem
    const P = X.Pix(W, H), N = (h) => parseInt(h.slice(1), 16), C = (k) => N(X.PAL?.[k] || k);
    const hex = { sky0: '#dfeaf6', sky1: '#eef4fb', snow: '#f4f8ff', snow2: '#d4e2f0', snow3: '#b8cadc', gr1: '#86c04a', gr3: '#67a63e', gr4: '#4c8a36', gr5: '#386c2e', gr6: '#2a5226', g0: '#fff0a0', g1: '#fbe7a1', g2: '#f6d050', g4: '#d8a030', bk1: '#8a5a2b', bk2: '#6b4423', bk3: '#4e2f19' };
    const K = (k) => N(hex[k]);
    const ground = H > W ? 196 : 112;
    P.rect(0, 0, W, ground, K('sky0')); P.rect(0, 0, W, Math.round(ground * 0.4), K('sky1'));
    // snöiga kullar längst bort
    for (let i = 0; i < 6; i++) { const cx = Math.round((i + 0.3) * W / 5), r = 30 + (i * 13) % 22; P.ellips(cx, ground + 4, r, 14, K('snow2')); P.ellips(cx - 3, ground + 2, r - 4, 11, K('snow')); }
    P.rect(0, ground, W, H - ground, K('snow'));
    for (let i = 0; i < W * (H - ground) / 30; i++) { const x = Math.floor(X.hash(i, 21, 4) * W), y = ground + Math.floor(X.hash(i, 22, 6) * (H - ground)); P.px(x, y, K('snow2')); }
    const trees = H > W ? [[34, 222, 24], [150, 218, 22], [92, 292, 54]] : [[62, 150, 36], [270, 146, 34], [168, 168, 50]];
    for (const [cx, base, r] of trees) {
      // skugga och en ring av grönt gräs i snön under trädet
      P.ellips(cx + 4, base + 2, Math.round(r * 0.9), Math.max(3, Math.round(r / 7)), K('snow3'));
      P.ellips(cx, base + 1, Math.round(r * 0.75), Math.max(3, Math.round(r / 8)), K('gr3')); P.ellips(cx - 2, base, Math.round(r * 0.6), Math.max(2, Math.round(r / 10)), K('gr1'));
      // stammen
      const tw = Math.max(4, Math.round(r / 7)), th = Math.round(r * 0.95);
      P.rect(cx - tw / 2, base - th, tw, th, K('bk2')); P.rect(cx - tw / 2, base - th, 1, th, K('bk1')); P.rect(cx + tw / 2 - 1, base - th, 1, th, K('bk3'));
      // kronan: mörk botten, mellanton, ljus uppe till vänster
      const ky = base - th - Math.round(r * 0.55);
      const lobes = [[0, 0, 1], [-0.55, 0.2, 0.62], [0.55, 0.2, 0.62], [-0.3, -0.45, 0.6], [0.32, -0.42, 0.58]];
      for (const [dx, dy, s] of lobes) P.ellips(cx + Math.round(dx * r), ky + Math.round(dy * r), Math.round(r * s * 0.78), Math.round(r * s * 0.66), K('gr5'));
      for (const [dx, dy, s] of lobes) P.ellips(cx + Math.round(dx * r) - 1, ky + Math.round(dy * r) - 2, Math.round(r * s * 0.7), Math.round(r * s * 0.56), K('gr4'));
      for (const [dx, dy, s] of lobes.slice(1)) P.ellips(cx + Math.round(dx * r) - Math.round(r * 0.12), ky + Math.round(dy * r) - Math.round(r * 0.14), Math.round(r * s * 0.38), Math.round(r * s * 0.28), K('gr3'));
      // blomklasar (lindblom): små ljusgula knippen med mörkare undersida
      const nb = Math.round(r * 1.1);
      for (let i = 0; i < nb; i++) {
        const a = X.hash(i, 31, cx) * Math.PI * 2, d = Math.sqrt(X.hash(i, 32, cx)) * 0.85;
        const bx = cx + Math.round(Math.cos(a) * d * r * 0.95), by = ky + Math.round(Math.sin(a) * d * r * 0.7);
        P.px(bx, by + 1, K('g4')); P.px(bx + 1, by + 1, K('g2')); P.px(bx, by, K('g1')); P.px(bx + 1, by, K('g0')); if (i % 3 === 0) P.px(bx - 1, by + 1, K('g2'));
      }
    }
    P.kontur();
    c.drawImage(P.canvas(), 0, 0);
    // bina runt kronorna
    const bin = H > W ? [[60, 150], [120, 165], [78, 205], [140, 200], [40, 180], [110, 230], [25, 140], [155, 140]] : [[120, 60], [200, 50], [230, 95], [100, 105], [40, 70], [300, 80], [150, 110], [255, 125], [75, 40]];
    bin.forEach(([x, y], i) => A.drawBee(c, x, y, i * 0.37, i % 2 === 0));
    // snöflingor över allt
    for (let i = 0; i < (W * H) / 650; i++) { const x = Math.floor(X.hash(i, 11, 3) * W), y = Math.floor(X.hash(i, 12, 5) * H), s = X.hash(i, 13, 2) < 0.3 ? 2 : 1; c.fillStyle = '#ffffff'; c.fillRect(x, y, s, s); }
    const big = Object.assign(document.createElement('canvas'), { width: W * 6, height: H * 6 }), g = big.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, W * 6, H * 6);
    return big.toDataURL('image/png');
  }, [W, H]);
  const png = path.join(UT, namn + '.png');
  fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('python', ['-c', `from PIL import Image; Image.open(r'${png}').convert('RGB').save(r'${png.replace('.png', '.jpg')}', quality=92)`]);
  fs.unlinkSync(png);
  console.log('✓', path.relative(ROOT, png.replace('.png', '.jpg')));
}
await br.close(); srv.close();
