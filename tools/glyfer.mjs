// Ritar alla tecken i pixeltypsnittet i 4x till shots/glyfer.png (koll av accenterna för de 15 språken).
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9481 + Math.floor(Math.random() * 300);
const srv = await startServer(PORT);
const br = await chromium.launch();
const pg = await br.newPage({ viewport: { width: 1000, height: 700 } });
await pg.goto(`http://127.0.0.1:${PORT}/tools/tom.html`);
await pg.evaluate(async () => {
  const f = await import('/js/font.js');
  const c = document.createElement('canvas'); c.width = 250; c.height = 190; document.body.appendChild(c);
  c.style.width = '1000px'; c.style.height = '680px'; c.style.imageRendering = 'pixelated';
  const x = c.getContext('2d'); x.fillStyle = '#1d2826'; x.fillRect(0, 0, 250, 170);
  const rader = ['AÀÁÂÃÄÅÆ CÇĆČ DĎ EÈÉÊËĚĘ GĞ', 'IÌÍÎÏİ NÑŃŇ OÒÓÔÕÖØŒ RŘ', 'SŚŠŞ TŤ UÙÚÛÜŮ YÝŸ ZŹŻŽ Ł ß',
    'aàáâãäåæ cçćč dď eèéêëěę gğ', 'iìíîïı nñńň oòóôõöøœ rř', 'sśšş tť uùúûüů yýÿ zźżž ł ¿¡ „“ ‚‘',
    'Über die Brücke, Straße', 'Ça m\'énerve, où est-ce?', 'Şimdi ğ ı İ ü ö ç', 'Příliš žluťoučký kůň', 'Zażółć gęślą jaźń', 'São João, ação, Ærø'];
  rader.forEach((r, i) => f.text(x, r, 3, 4 + i * 14, { color: '#e9dcc0' }));
});
await pg.screenshot({ path: 'shots/glyfer.png', clip: { x: 0, y: 0, width: 1000, height: 680 } });
await br.close(); srv.close(); process.exit(0);
