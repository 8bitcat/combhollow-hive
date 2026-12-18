// Game Center för Combhollow Hive via App Store Connect API (bonusregel 12, Carl 2026-12-14). Mönster: asc-event.mjs.
// Nyckeln (94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-gamecenter.mjs forutsattning     App ID:t har GAME_CENTER? App Store-profilen har entitlementen?
//   node app/tools/asc-gamecenter.mjs lage              Game Center, topplistorna och prestationerna
//   node app/tools/asc-gamecenter.mjs skapa             slå på Game Center och skapa/uppdatera topplistor, prestationer, texter
//   node app/tools/asc-gamecenter.mjs bilder [mapp]     prestationsbilderna (<id>.png 1024×1024, standard app/store/gamecenter,
//                                                       ritade av gamecenter-bilder.py); klara hoppas över, --om byter alla
//   node app/tools/asc-gamecenter.mjs koppla <version>  Game Center på appversionen + topplistor/prestationer med i inskicket
// Id:na här och i js/gamecenter.js måste vara samma. Ett vendorIdentifier kan aldrig återanvändas efter att det
// tagits bort hos Apple – byt aldrig namn på dem.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6847474246', BUNDLE = 'io.eightbitcat.combhollowhive';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// 429 (nyckeln delas av alla sessioner): vänta och försök igen
async function call(method, p, body, varv = 0) {
  try { return await call1(method, p, body); } catch (e) {
    if (e.status !== 429 || varv >= 12) throw e;
    const s = 60 + varv * 30; console.log(`  (429 – väntar ${s} s, försök ${varv + 2})`);
    await new Promise((r) => setTimeout(r, s * 1000)); return call(method, p, body, varv + 1);
  }
}
async function call1(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const rel = (type, id) => ({ data: { type, id } });
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); return true; } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; return false; } };

// appens språk i App Store Connect (samma som LOKAL i asc-app.mjs)
const LOC = { sv: 'sv', en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', cs: 'cs' };
const SPRAK = Object.keys(LOC);

// ---------- prestationerna (inga än – s7 i rapporten 18 dec gäller topplistorna) ----------
export const PRESTATIONER = [];

// ---------- topplistorna (s7, 1.1): [namn, ändelse (många), ändelse (en)] – id:na är samma som LB i js/gamecenter.js ----------
export const TOPPLISTOR = [
  { id: 'combhollow.lb.year_honey', ref: 'Årets honung (bästa året)', text: {
    en: ['Best Year of Honey', ' honey', ' honey'], sv: ['Årets bästa honung', ' honung', ' honung'], de: ['Bestes Honigjahr', ' Honig', ' Honig'],
    fr: ['Meilleure année de miel', ' miel', ' miel'], es: ['Mejor año de miel', ' miel', ' miel'], it: ['Miglior anno di miele', ' miele', ' miele'],
    pt: ['Melhor ano de mel', ' mel', ' mel'], nl: ['Beste honingjaar', ' honing', ' honing'], nb: ['Beste honningår', ' honning', ' honning'],
    da: ['Bedste honningår', ' honning', ' honning'], fi: ['Paras hunajavuosi', ' hunajaa', ' hunajaa'], pl: ['Najlepszy rok miodu', ' miodu', ' miodu'],
    tr: ['En iyi bal yılı', ' bal', ' bal'], id: ['Tahun madu terbaik', ' madu', ' madu'], cs: ['Nejlepší rok medu', ' medu', ' medu'] } },
  { id: 'combhollow.lb.hive_size', ref: 'Kupans storlek (celler)', text: {
    en: ['Biggest Hive', ' cells', ' cell'], sv: ['Största kupan', ' celler', ' cell'], de: ['Größter Bienenstock', ' Zellen', ' Zelle'],
    fr: ['Plus grande ruche', ' alvéoles', ' alvéole'], es: ['Colmena más grande', ' celdas', ' celda'], it: ['Alveare più grande', ' celle', ' cella'],
    pt: ['Maior colmeia', ' células', ' célula'], nl: ['Grootste bijenkast', ' cellen', ' cel'], nb: ['Største kube', ' celler', ' celle'],
    da: ['Største bistade', ' celler', ' celle'], fi: ['Suurin pesä', ' kennoa', ' kenno'], pl: ['Największy ul', ' komórek', ' komórka'],
    tr: ['En büyük kovan', ' hücre', ' hücre'], id: ['Sarang terbesar', ' sel', ' sel'], cs: ['Největší úl', ' buněk', ' buňka'] } },
];

// kontroller: alla språk, inga emojier, högst 100 poäng var och 1000 totalt
{
  let summa = 0;
  for (const p of [...PRESTATIONER, ...TOPPLISTOR]) {
    for (const l of SPRAK) if (!p.text[l]) throw new Error(`${p.id}: saknar ${l}`);
    if (/\p{Extended_Pictographic}/u.test(JSON.stringify(p.text))) throw new Error(`${p.id}: emojier`);
    for (const [l, [t]] of Object.entries(p.text)) if ([...t].length > 30) throw new Error(`${p.id} ${l}: titeln är ${[...t].length} tecken`);
    if (p.poang) { if (p.poang > 100) throw new Error(`${p.id}: över 100 poäng`); summa += p.poang; }
  }
  if (summa > 1000) throw new Error(`prestationerna har ${summa} poäng (högst 1000)`);
}
const texterPa = (p) => Object.entries(LOC).map(([k, locale]) => [locale, p.text[k]]);

async function detalj() {
  try { return (await get(`/v1/apps/${APP}/gameCenterDetail`)).data; } catch (e) { if (e.status === 404) return null; throw e; }
}

const OM = process.argv.includes('--om');
const [, , cmd, a1] = process.argv.filter((x) => x !== '--om');

if (cmd === 'forutsattning') {
  const bid = (await get(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=5`)).data.find((b) => b.attributes.identifier === BUNDLE);
  const caps = await alla(`/v1/bundleIds/${bid.id}/bundleIdCapabilities`);
  console.log('förmågor på App ID:', caps.map((c) => c.attributes.capabilityType).join(', '));
  if (!caps.some((c) => c.attributes.capabilityType === 'GAME_CENTER')) {
    await steg('GAME_CENTER på App ID:t', async () => {
      await call('POST', '/v1/bundleIdCapabilities', { data: { type: 'bundleIdCapabilities', attributes: { capabilityType: 'GAME_CENTER' }, relationships: { bundleId: rel('bundleIds', bid.id) } } });
      return 'påslagen';
    });
  }
  for (const p of await alla(`/v1/bundleIds/${bid.id}/profiles?limit=50`)) {
    if (p.attributes.profileType !== 'IOS_APP_STORE') continue;
    const inn = Buffer.from(p.attributes.profileContent, 'base64').toString('latin1');
    console.log(`profil ${p.attributes.name} ${p.attributes.profileState}: game-center ${inn.includes('com.apple.developer.game-center') ? 'JA' : 'NEJ'}, aps ${inn.includes('aps-environment') ? 'JA' : 'NEJ'}`);
  }
}

if (cmd === 'lage') {
  const d = await detalj();
  if (!d) { console.log('Game Center är inte påslaget för appen'); process.exit(0); }
  console.log('gameCenterDetail', d.id, JSON.stringify(d.attributes));
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`)) console.log(' topplista', x.attributes.vendorIdentifier, x.id, x.attributes.referenceName);
  for (const x of await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`)) {
    const lok = await alla(`/v1/gameCenterAchievements/${x.id}/localizations?limit=50`);
    let bilder = 0;
    for (const l of lok) { try { const b = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data; if (b?.attributes?.assetDeliveryState?.state === 'COMPLETE') bilder++; } catch { /* ingen */ } }
    console.log(' prestation', x.attributes.vendorIdentifier, x.id, `${x.attributes.points}p`, `${lok.length} språk, ${bilder} bilder klara`);
  }
}

if (cmd === 'skapa') {
  let d = await detalj();
  if (!d) {
    await steg('Game Center på appen', async () => {
      d = (await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', APP) } } })).data;
      return d.id;
    });
  }
  if (!d) throw new Error('inget gameCenterDetail');
  const harLb = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterLeaderboards?limit=200`);
  for (const t of TOPPLISTOR) {
    let lb = harLb.find((x) => x.attributes.vendorIdentifier === t.id);
    const attrs = { referenceName: t.ref, defaultFormatter: 'INTEGER', submissionType: 'BEST_SCORE', scoreSortType: 'DESC' };
    await steg(`topplista ${t.id}`, async () => {
      if (lb) { await call('PATCH', `/v1/gameCenterLeaderboards/${lb.id}`, { data: { type: 'gameCenterLeaderboards', id: lb.id, attributes: { referenceName: t.ref } } }); return 'finns'; }
      lb = (await call('POST', '/v1/gameCenterLeaderboards', { data: { type: 'gameCenterLeaderboards', attributes: { ...attrs, vendorIdentifier: t.id }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${lb.id}`;
    });
    if (!lb) continue;
    const lok = await alla(`/v1/gameCenterLeaderboards/${lb.id}/localizations?limit=50`);
    for (const [locale, [name, formatterSuffix, formatterSuffixSingular]] of texterPa(t)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${t.id} ${locale}`, async () => {
        const at = { name, formatterSuffix, formatterSuffixSingular };
        if (f) { await call('PATCH', `/v1/gameCenterLeaderboardLocalizations/${f.id}`, { data: { type: 'gameCenterLeaderboardLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterLeaderboardLocalizations', { data: { type: 'gameCenterLeaderboardLocalizations', attributes: { locale, ...at }, relationships: { gameCenterLeaderboard: rel('gameCenterLeaderboards', lb.id) } } });
        return 'ny';
      });
    }
  }
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  for (const p of PRESTATIONER) {
    let a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    await steg(`prestation ${p.id}`, async () => {
      if (a) { await call('PATCH', `/v1/gameCenterAchievements/${a.id}`, { data: { type: 'gameCenterAchievements', id: a.id, attributes: { referenceName: p.ref, points: p.poang, showBeforeEarned: true, repeatable: false } } }); return 'finns'; }
      a = (await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements', attributes: { referenceName: p.ref, vendorIdentifier: p.id, points: p.poang, showBeforeEarned: true, repeatable: false }, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id) } } })).data;
      return `skapad ${a.id}`;
    });
    if (!a) continue;
    const lok = await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`);
    for (const [locale, [name, besk]] of texterPa(p)) {
      const f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${p.id} ${locale}`, async () => {
        const at = { name, beforeEarnedDescription: besk, afterEarnedDescription: besk };
        if (f) { await call('PATCH', `/v1/gameCenterAchievementLocalizations/${f.id}`, { data: { type: 'gameCenterAchievementLocalizations', id: f.id, attributes: at } }); return 'uppdaterad'; }
        await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations', attributes: { locale, ...at }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', a.id) } } });
        return 'ny';
      });
    }
  }
}

if (cmd === 'bilder') {
  const mapp = a1 || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'store', 'gamecenter');
  const d = await detalj();
  if (!d) throw new Error('Game Center är inte påslaget – kör skapa först');
  const harA = await alla(`/v1/gameCenterDetails/${d.id}/gameCenterAchievements?limit=200`);
  for (const p of PRESTATIONER) {
    const a = harA.find((x) => x.attributes.vendorIdentifier === p.id);
    const fil = path.join(mapp, p.id.split('.').pop() + '.png');
    if (!a || !fs.existsSync(fil)) { console.log(`✗ ${p.id}: ${a ? 'bild saknas ' + fil : 'prestationen finns inte'}`); process.exitCode = 1; continue; }
    const buf = fs.readFileSync(fil);
    for (const l of await alla(`/v1/gameCenterAchievements/${a.id}/localizations?limit=50`)) {
      await steg(`  ${p.id} ${l.attributes.locale}`, async () => {
        try {
          const g = (await get(`/v1/gameCenterAchievementLocalizations/${l.id}/gameCenterAchievementImage`)).data;
          // en bild som redan är klar hos Apple byts bara med --om (så att en avbruten körning kan fortsätta)
          if (g && !OM && ['COMPLETE', 'UPLOAD_COMPLETE'].includes(g.attributes?.assetDeliveryState?.state)) return 'finns redan';
          if (g) await call('DELETE', `/v1/gameCenterAchievementImages/${g.id}`);
        } catch (e) { if (e.status !== 404) throw e; }
        const res = (await call('POST', '/v1/gameCenterAchievementImages', { data: { type: 'gameCenterAchievementImages', attributes: { fileName: path.basename(fil), fileSize: buf.length }, relationships: { gameCenterAchievementLocalization: rel('gameCenterAchievementLocalizations', l.id) } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/gameCenterAchievementImages/${res.id}`, { data: { type: 'gameCenterAchievementImages', id: res.id, attributes: { uploaded: true } } });
        return path.basename(fil);
      });
    }
  }
}

if (cmd === 'koppla') {
  // Game Center på appversionen; nya topplistor och prestationer följer med versionen in till App Review
  if (!a1) throw new Error('ange versionen, t.ex. 1.1');
  const v = (await get(`/v1/apps/${APP}/appStoreVersions?filter[versionString]=${a1}&filter[platform]=IOS&limit=5`)).data[0];
  if (!v) throw new Error(`ingen appversion ${a1}`);
  let gv = null;
  try { gv = (await get(`/v1/appStoreVersions/${v.id}/gameCenterAppVersion`)).data; } catch (e) { if (e.status !== 404) throw e; }
  if (!gv) {
    await steg(`Game Center på version ${a1}`, async () => {
      gv = (await call('POST', '/v1/gameCenterAppVersions', { data: { type: 'gameCenterAppVersions', relationships: { appStoreVersion: rel('appStoreVersions', v.id) } } })).data;
      return gv.id;
    });
  } else console.log(`✓ Game Center finns redan på version ${a1} (${gv.id})`);
  const d = await detalj();
  for (const [typ, lista, relTyp] of [['gameCenterLeaderboards', TOPPLISTOR, 'gameCenterLeaderboard'], ['gameCenterAchievements', PRESTATIONER, 'gameCenterAchievement']]) {
    const finns = await alla(`/v1/gameCenterDetails/${d.id}/${typ}?limit=200`);
    const slapptyp = relTyp + 'Releases';
    const slappta = new Set();
    try { for (const r of await alla(`/v1/gameCenterDetails/${d.id}/${typ === 'gameCenterLeaderboards' ? 'leaderboardReleases' : 'achievementReleases'}?limit=200&include=${relTyp}`)) slappta.add(r.relationships?.[relTyp]?.data?.id); } catch { /* inga än */ }
    for (const x of lista) {
      const o = finns.find((f) => f.attributes.vendorIdentifier === x.id);
      if (!o) { console.log(`✗ ${x.id} finns inte – kör skapa`); process.exitCode = 1; continue; }
      if (slappta.has(o.id)) { console.log(`✓ ${x.id} redan med`); continue; }
      await steg(`${x.id} med i inskicket`, async () => {
        await call('POST', `/v1/${slapptyp}`, { data: { type: slapptyp, relationships: { gameCenterDetail: rel('gameCenterDetails', d.id), [relTyp]: rel(typ, o.id) } } });
        return 'ok';
      });
    }
  }
}
