// Kollar tools/i18n/butik-<id>.json mot App Store-gränserna och mot butik.json (samma nycklar, platshållare).
import fs from 'fs';
const EN = JSON.parse(fs.readFileSync('tools/i18n/butik.json', 'utf8'));
const G = { name: 30, subtitle: 30, promo: 170, description: 4000, whatsNew: 4000, keywords: 100 };
let fel = 0;
for (const f of fs.readdirSync('tools/i18n').filter((x) => /^butik-.+\.json$/.test(x)).sort()) {
  const B = JSON.parse(fs.readFileSync('tools/i18n/' + f, 'utf8')), ut = [];
  for (const [k, max] of Object.entries(G)) { const v = B.store?.[k]; if (!v) ut.push(`store.${k} saknas`); else if ([...v].length > max) ut.push(`store.${k} ${[...v].length}/${max}`); }
  if (B.store?.keywords && /,\s/.test(B.store.keywords)) ut.push('keywords har mellanslag efter komma');
  for (const k of Object.keys(EN.iap)) { const [n, d] = B.iap?.[k] || []; if (!n || !d) ut.push(`iap.${k} saknas`); else { if ([...n].length > 30) ut.push(`iap.${k} namn ${[...n].length}/30`); if ([...d].length > 45) ut.push(`iap.${k} text ${[...d].length}/45`); } }
  for (const k of Object.keys(EN.gc)) { const v = B.gc?.[k]; if (!v || v.length !== EN.gc[k].length) ut.push(`gc.${k} saknas/fel form`); else if ([...v[0]].length > 30) ut.push(`gc.${k} titel ${[...v[0]].length}/30`); else if (k.startsWith('lb.') && (!v[1].startsWith(' ') || !v[2].startsWith(' '))) ut.push(`gc.${k} ändelse utan mellanslag`); }
  for (const k of Object.keys(EN.push)) { const v = B.push?.[k]; if (!v) ut.push(`push.${k} saknas`); else if ((v.match(/\{\d\}/g) || []).sort().join() !== (EN.push[k].match(/\{\d\}/g) || []).sort().join()) ut.push(`push.${k} platshållare`); }
  if (B.store?.name !== EN.store.name) ut.push(`store.name ändrat: ${B.store?.name}`);
  fel += ut.length;
  console.log(`${f}: ${ut.length ? ut.join(' · ') : 'ok'}`);
}
process.exit(fel ? 1 : 0);
