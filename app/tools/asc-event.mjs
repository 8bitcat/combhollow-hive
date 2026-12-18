// Händelser i App Store (In-App Events) för Combhollow Hive via API (kopierad från snabbfilen 2026-12-07, Carl: «steg 2»). Händelserna
// syns på produktsidan, i sökresultaten och kan lyftas av Apple på fliken Spel – på alla språk som har en text här.
// Nyckeln (Codemagic-nyckeln 94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                  händelserna och deras läge
//   node app/tools/asc-event.mjs skapa [id]            skapa/uppdatera händelserna, texterna och tiderna (id = bara den händelsen –
//                                                      en publicerad händelse ska inte röras i onödan)
//   node app/tools/asc-event.mjs bilder <id> <mapp>    eventkortet (kort.jpg, 1920×1080) och detaljsidan (sida.jpg, 1080×1920)
//   node app/tools/asc-event.mjs skicka <id>           skicka händelsen till App Review
// Bilderna tas med app/tools/event-snap.mjs → app/store/event/<id>/<locale>/. (Grundreglerna, bonus 11: skickas in utan att fråga.)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6847474246';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

// appens språk i App Store Connect (samma som LOKAL i asc-app.mjs)
const LOC = { sv: 'sv', en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it', pt: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', fi: 'fi', pl: 'pl', tr: 'tr', id: 'id', cs: 'cs' };
// s6 (rapporten 18 dec): publiceras så tidigt Apple tillåter – högst 14 dagar före start, aldrig bakåt i tiden (nästa hela timme + 1 h)
const publicering = (start) => new Date(Math.max(new Date(start).getTime() - 14 * 864e5, Math.ceil(Date.now() / 36e5) * 36e5 + 36e5)).toISOString().replace('.000', '');
// text per språk: [namn ≤30, kort ≤50, lång ≤120] – Apple tillåter inga emojier
export const EVENTS = {
  // Lindblomningen (js/data.js EVENTS 'lindblom', 15–22 jan 2027, telefonens datum till och med): Lindallén är öppen för
  // alla, blommar och ger dubbel nektar. Tiderna i svensk tid (CET): 15 jan 00:00 till 23 jan 00:00. Flyttas de: ändra båda.
  lindblom: {
    ref: 'Lindblomningen 2027', lank: 'combhollow://lindblom', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    start: '2027-01-14T23:00:00Z', slut: '2027-01-22T23:00:00Z',
    text: {
      en: ['Linden Bloom', 'Double nectar in Linden Avenue', 'The lindens bloom in midwinter. For one week Linden Avenue is open to every hive and gives double nectar.'],
      sv: ['Lindblomningen', 'Dubbel nektar i Lindallén', 'Lindarna blommar mitt i vintern. I en vecka är Lindallén öppen för alla kupor och ger dubbel nektar.'],
      de: ['Die Lindenblüte', 'Doppelter Nektar in der Lindenallee', 'Die Linden blühen mitten im Winter. Eine Woche lang ist die Lindenallee für alle offen und gibt doppelt Nektar.'],
      fr: ['La floraison des tilleuls', 'Double nectar dans l\'allée des tilleuls', 'Les tilleuls fleurissent en plein hiver. Une semaine durant, l\'allée est ouverte à toutes les ruches : double nectar.'],
      es: ['La floración del tilo', 'Doble néctar en el paseo de tilos', 'Los tilos florecen en pleno invierno. Durante una semana el paseo está abierto a todas las colmenas con doble néctar.'],
      it: ['La fioritura dei tigli', 'Nettare doppio nel viale dei tigli', 'I tigli fioriscono in pieno inverno. Per una settimana il viale è aperto a tutti gli alveari e dà nettare doppio.'],
      pt: ['A floração das tílias', 'Néctar em dobro na Alameda das Tílias', 'As tílias florescem em pleno inverno. Por uma semana a alameda fica aberta a todas as colmeias com néctar em dobro.'],
      nl: ['De lindebloei', 'Dubbel nectar in de Lindelaan', 'De linden bloeien midden in de winter. Een week lang is de Lindelaan open voor iedereen en geeft ze dubbel nectar.'],
      nb: ['Lindeblomstringen', 'Dobbel nektar i Lindealléen', 'Lindene blomstrer midt på vinteren. I en uke er Lindealléen åpen for alle kuber og gir dobbel nektar.'],
      da: ['Lindeblomstringen', 'Dobbelt nektar i Lindealléen', 'Lindetræerne blomstrer midt om vinteren. I en uge er Lindealléen åben for alle bistader og giver dobbelt nektar.'],
      fi: ['Lehmusten kukinta', 'Tuplasti mettä Lehmusalleella', 'Lehmukset kukkivat keskellä talvea. Viikon ajan Lehmusalleeni on auki kaikille pesille ja antaa tuplasti mettä.'],
      pl: ['Kwitnienie lip', 'Podwójny nektar w Alei lipowej', 'Lipy kwitną w środku zimy. Przez tydzień Aleja lipowa jest otwarta dla wszystkich uli i daje podwójny nektar.'],
      tr: ['Ihlamur Çiçeklenmesi', 'Ihlamur Yolu\'nda iki kat nektar', 'Ihlamurlar kışın ortasında çiçek açıyor. Bir hafta boyunca Ihlamur Yolu tüm kovanlara açık ve iki kat nektar veriyor.'],
      id: ['Mekarnya Linden', 'Nektar ganda di Jalan Linden', 'Pohon linden mekar di tengah musim dingin. Selama seminggu Jalan Linden terbuka untuk semua sarang dengan nektar ganda.'],
      cs: ['Kvetení lip', 'Dvojnásobek nektaru v Lipové aleji', 'Lípy kvetou uprostřed zimy. Celý týden je Lipová alej otevřená všem úlům a dává dvojnásobek nektaru.'],
    },
  },
};
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [a, b, c]] of Object.entries(E.text)) {
  if ([...a].length > 30 || [...b].length > 50 || [...c].length > 120) throw new Error(`${id} ${l}: för lång text (${[...a].length}/${[...b].length}/${[...c].length})`);
}
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if ((new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1, a2] = process.argv;
if (cmd === 'koll') console.log('texterna håller gränserna');
if (cmd === 'lage') {
  for (const e of await finns()) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    // bildernas läge per språk (COMPLETE = klar hos Apple)
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // bara länderna där appen finns (Kina m.fl. är otillgängliga och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, deepLink: E.lank, badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish || publicering(E.start), eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    const sub = await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
