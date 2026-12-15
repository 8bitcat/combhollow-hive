// Plockar ut alla textpar [engelska, svenska] ur js/*.js till tools/i18n/kallor.json (underlag för översättningen)
// och kollar översättningarna i js/i18n/<id>.js: saknade nycklar, {0}-platshållare, \n och tecken som typsnittet saknar.
//   node tools/i18n-ut.mjs            → kallor.json + rapport
import fs from 'fs';
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const { known } = await import('../js/font.js');
const re = /\[\s*(['"`])((?:\\.|(?!\1).)*?)\1\s*,\s*(['"`])((?:\\.|(?!\3).)*?)\3\s*\]/gs;
const ev = (q, body) => Function(`return ${q}${body}${q}`)();
const ut = new Map(), mallar = [];
for (const f of fs.readdirSync('js').filter((x) => x.endsWith('.js') && x !== 'i18n.js')) {
  const src = fs.readFileSync('js/' + f, 'utf8');
  for (const m of src.matchAll(re)) {
    if ((m[1] === '`' && m[2].includes('${')) || (m[3] === '`' && m[4].includes('${'))) { mallar.push(`${f}: ${m[2].slice(0, 60)}`); continue; }
    let en, sv; try { en = ev(m[1], m[2]); sv = ev(m[3], m[4]); } catch { continue; }
    if (/^#[0-9a-f]{3,8}$/i.test(en) || (/^[a-z_0-9]+$/.test(en) && /^[a-z_0-9]+$/.test(sv)) || !/[A-Za-z]/.test(en)) continue;
    const rad = src.slice(0, m.index).split('\n').length;
    if (!ut.has(en)) ut.set(en, { en, sv, var: `${f}:${rad}` });
  }
}
const lista = [...ut.values()];
fs.writeFileSync('tools/i18n/kallor.json', JSON.stringify(lista, null, 1));
console.log(`texter: ${lista.length} (${lista.reduce((a, x) => a + x.en.length, 0)} tecken engelska)${mallar.length ? `; mallar med \${} hoppas över: ${mallar.length}` : ''}`);
mallar.forEach((m) => console.log('  MALL', m));
// kolla översättningarna
const ph = (s) => (s.match(/\{\d\}/g) || []).sort().join(',');
for (const f of fs.readdirSync('js/i18n').filter((x) => x.endsWith('.js')).sort()) {
  const T = (await import(`../js/i18n/${f}?${Date.now()}`)).default;
  const fel = [];
  let saknas = 0;
  for (const x of lista) {
    const t = T[x.en];
    if (t == null) { saknas++; continue; }
    if (ph(t) !== ph(x.en)) fel.push(`platshållare: ${JSON.stringify(x.en.slice(0, 40))}`);
    if ((t.match(/\n/g) || []).length !== (x.en.match(/\n/g) || []).length) fel.push(`radbrytning: ${JSON.stringify(x.en.slice(0, 40))}`);
    const bad = [...t.replace(/\{\d\}/g, '')].filter((c) => c !== '\n' && !known(c));
    if (bad.length) fel.push(`tecken ${[...new Set(bad)].join('')}: ${JSON.stringify(t.slice(0, 40))}`);
  }
  const extra = Object.keys(T).filter((k) => !ut.has(k)).length;
  console.log(`${f}: ${Object.keys(T).length} texter, saknas ${saknas}, överflödiga ${extra}, fel ${fel.length}`);
  fel.slice(0, 12).forEach((x) => console.log('   ', x));
}
