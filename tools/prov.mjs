// Spelets prov i ett kommando: npm test (node tools/prov.mjs) → status 0 när alla är godkända.
// sprak-prov, kop-prov, dela-prov och utan-nat är kvar från Hollowmere-mallen (väntar på __hm/__qm) och körs inte.
// Proven i tools/dbg/ (guiden, utan nät, ljudet med iPhones status 0) ligger utanför repot och körs om de finns.
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROV = [['tools/i18n-ut.mjs'], ['tools/i18n-butik-koll.mjs'], ['tools/miljo-prov.mjs'],
  ['tools/dbg/ljud-status0.mjs'], ['tools/dbg/offline.mjs'], ['tools/dbg/guide.mjs', 'en'], ['tools/dbg/guide.mjs', 'de'], ['tools/vinter-prov.mjs', 'sv'], ['tools/vinter-prov.mjs', 'de'], ['tools/kupa-prov.mjs', 'sv'], ['tools/uppdrag-prov.mjs']];
let fel = 0;
for (const [f, ...a] of PROV) {
  if (!fs.existsSync(path.join(ROOT, f))) { console.log(`– ${f} finns inte, hoppas över`); continue; }
  const r = spawnSync(process.execPath, [f, ...a], { cwd: ROOT, encoding: 'utf8', timeout: 600000 });
  const sista = `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').slice(-1)[0];
  console.log(`${r.status === 0 ? '✓' : '✗'} ${[f, ...a].join(' ')}: ${sista}`);
  if (r.status !== 0) fel++;
}
console.log(fel ? `PROV UNDERKÄNDA (${fel})` : 'ALLA PROV GODKÄNDA');
process.exit(fel ? 1 : 0);
