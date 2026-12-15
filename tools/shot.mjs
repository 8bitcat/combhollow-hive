// Skärmbilder med Playwright: node tools/shot.mjs [sv|en] [bredd höjd dpr]
// Ny spelare → guiden steg för steg, ängen, butiken och alla rutor. Bilderna hamnar i shots/.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 393), H = +(process.argv[4] || 852), D = +(process.argv[5] || 3);
const PORT = 8981 + Math.floor(Math.random() * 500);
fs.mkdirSync('shots', { recursive: true });
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: D });
const errs = [];
pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
pg.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
await pg.route('**/stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
await pg.route('**/appar.8bitcat.io/**', (r) => r.fulfill({ status: 404, body: '' }));
await pg.route('**/combhollow.8bitcat.io/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"kod":"123456","gavor":2,"vanner":[{"kod":"222333","namn":"Busy Bee","rang":203,"streak":4,"kupa":"43DR142HO133PO153BA144VA132HO1","inne":true},{"kod":"444555","namn":"Amber Drone","rang":101,"streak":0,"kupa":"43DR142HO1","inne":false}]}' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=${lang}`);
await pg.waitForFunction(() => window.__ch?.ready, null, { timeout: 20000 });
const n = { i: 0 };
const shot = async (name) => { await pg.waitForTimeout(350); await pg.screenshot({ path: `shots/${lang}-${String(++n.i).padStart(2, '0')}-${name}.png` }); };
const ev = (f, a) => pg.evaluate(f, a);
const V = await ev(() => ({ ...window.__ch.V }));
// tryck på en logisk punkt i spelets koordinater
const tap = async (lx, ly) => { const p = await ev(([x, y]) => { const v = window.__ch.V, r = document.getElementById('game').getBoundingClientRect(); return [x * r.width / v.W, y * r.height / v.H]; }, [lx, ly]); await pg.mouse.click(p[0], p[1]); await pg.waitForTimeout(120); };
// hitta en tryckyta via namnet i ui.js (window.__ch.hits) om den finns
await pg.waitForTimeout(1500);
await shot('start-guide1');
const G = () => ev(() => ({ guide: window.__ch.G.guide, modal: window.__ch.G.modal, screen: window.__ch.G.screen }));
console.log('läge', JSON.stringify(await G()), 'V', JSON.stringify(V));
const step = (f, a) => ev(f, a);
// guiden: kör stegen via spelets egna funktioner när knapparna inte går att hitta, och ta en bild per steg
await step(() => window.__ch.G.show('build')); await shot('bygg');
await step(() => window.__ch.G.close());
await step(() => { window.__ch.G.go('meadow'); }); await shot('angen');
await step(() => { window.__ch.G.go('hive'); });
for (const m of ['shop', 'gift', 'friends', 'settings', 'goal', 'more', 'lang', 'notis']) { await step((k) => window.__ch.G.show(k), m); await shot('ruta-' + m); await step(() => window.__ch.G.close()); }
// spola fram tiden: 3 minuter med bin på ängen
await step(() => { const c = window.__ch; c.G.guideSkip(); for (let i = 0; i < 900; i++) c.step(0.2, null); });
await shot('efter-3min');
await step(() => { const c = window.__ch; c.S.yt = 12 * 90 - 1; c.S.res.honey = 9999; });
await pg.waitForTimeout(600);
await shot('host-slut');
await step(() => window.__ch.G.show('winter')); await shot('vinter');
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga fel i konsolen');
await br.close(); srv.close();
