// Balansprov: en enkel bot spelar tre år (skickar bin, bygger, uppgraderar) i snabbspolad tid.
// node tools/balans.mjs  → honung vid höstens slut mot vintermålet, per år
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = 9300 + (process.pid % 600);
const srv = await startServer(PORT);
const br = await chromium.launch(); const pg = await br.newPage();
await pg.route('**/*.8bitcat.io/**', (r) => r.fulfill({ status: 404, body: '' }));
await pg.goto(`http://127.0.0.1:${PORT}/?lang=en`);
await pg.waitForFunction(() => window.__ch?.ready);
const lazy = process.argv[2] === 'lat';  // «lat» spelare: kollar in var 3:e minut i stället för var 10:e sekund
const res = await pg.evaluate(async (lazy) => {
  const { ST, S, G } = window.__ch; G.guideSkip();
  const log = [];
  const BUILD = (k) => { const sl = ST.slots(); if (!sl.length || S.res.wax < ST.nextCost()) return false; const p = sl[0]; return ST.build(p.q, p.r, k); };
  for (let year = 1; year <= 6; year++) {
    const need = ST.winterNeed(); let t = 0, act = lazy ? 180 : 10, nb = 0, reach = 0;
    while (!ST.yearEnd()) {
      ST.step(0.5, null); t += 0.5; if (!reach && S.res.honey >= need) reach = Math.round(t / 60 * 10) / 10;
      if (t % act < 0.5) {
        ST.sendAll();
        const C = ST.caps();
        // bygg: förråd när honungen närmar sig taket, barnkammare om bina är få, annars vaxverkstad
        const va = ST.typeCount('VA', false), ba = ST.typeCount('BA', false);
        const want = va < 1 ? 'VA' : C.honey < need * 1.1 ? 'HO' : S.bees >= C.bees - 1 && ba <= va ? 'BA' : S.res.pollen > C.pollen * 0.85 ? 'PO' : va < 1 + Math.floor(ST.cellCount() / 4) ? 'VA' : 'HO';
        if (BUILD(want)) nb++;
        else if (!ST.slots().length || S.res.wax >= 60) {   // ingen plats: uppgradera det billigaste förrådet
          const k = Object.keys(S.cells).filter((x) => S.cells[x].k === 'HO' && S.cells[x].lvl < 3).sort((a, b) => S.cells[a].lvl - S.cells[b].lvl)[0];
          if (k) { const [q, r] = k.split(',').map(Number); if (S.res.wax >= ST.upCost(S.cells[k])) ST.upgrade(q, r); }
        }
      }
    }
    log.push({ year, need, honey: Math.round(S.res.honey), cap: ST.caps().honey, bees: S.bees, cells: ST.cellCount(), built: nb, minuter: reach, wax: Math.round(S.res.wax) });
    const r = ST.winter(); if (r.ok && r.choice) ST.chooseAbility(r.choice[0]);
    log[log.length - 1].ok = r.ok;
  }
  return log;
}, lazy);
console.table(res);
await br.close(); srv.close();
