// Test av alla vägar mot den driftsatta servern (combhollow.8bitcat.io) eller en lokal (QM_SERVER=http://127.0.0.1:8787
// med `npx wrangler dev`). Skapar låtsasinstallationer, provar kontraktet och städar bort dem med /bort.
// Kompispushen torrkörs (inget skickas); en riktig push går till en påhittad pushkod, och Apple ska svara
// BadDeviceToken (= nyckeln och JWT:n godtas, koden är okänd).
// Testnyckeln läses ur C:/Users/palss/.secrets/combhollow-test.txt (eller QM_TEST_NYCKEL) och skrivs aldrig ut.
//   node server/test.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';

const URL_ = process.env.QM_SERVER || 'https://combhollow.8bitcat.io';
const nyckel = process.env.QM_TEST_NYCKEL || fs.readFileSync('C:/Users/palss/.secrets/combhollow-test.txt', 'utf8').trim();
const post = async (p, body) => { const r = await fetch(URL_ + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const get = async (p) => { const r = await fetch(URL_ + p); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };

const H = 3600e3, DAG = 24 * H;
const nu = Date.now(), utcH = new Date(nu).getUTCHours(), idag = new Date(nu).toISOString().slice(0, 10);
const TZ_DAG = (utcH - 12) * 60;                       // klockan är 12 hos mottagaren
const TZ_NATT = (utcH - (utcH >= 11 ? 23 : 2)) * 60;    // klockan är 23 eller 02 hos mottagaren
const tok = () => crypto.randomBytes(32).toString('hex');
const alla = [];
const ny = async (namn, sprak, tz, token) => {
  const id = crypto.randomUUID(); alla.push(id);
  const r = await post('/reg', { id, namn, sprak, tz, ...(token ? { token } : {}), rang: 1, streak: 2 });
  return { id, namn, kod: r.kod, token };
};

try {
  // ---- grunden ----
  const rot = await fetch(URL_ + '/');
  check(rot.status === 200 && (await rot.text()).includes('Combhollow Hive'), 'GET / svarar 200 med en rad text');
  const A = await ny('Foggy Owl', 'sv', TZ_DAG, tok());
  const B = await ny('Amber Fox', 'en', TZ_DAG, tok());
  const C = await ny('Quiet Heron', 'en', TZ_NATT, tok());
  const D = await ny('Dusty Badger', 'en', 'Europe/Stockholm');
  const E = await ny('Velvet Moth', 'sv', TZ_DAG, tok());
  check([A, B, C, D, E].every((x) => /^\d{6}$/.test(x.kod)), `/reg ger sexsiffriga koder (${[A, B, C, D, E].map((x) => x.kod).join(', ')})`);
  check(new Set([A, B, C, D, E].map((x) => x.kod)).size === 5, 'koderna är unika');
  check((await post('/reg', { id: A.id, namn: 'Foggy Owl', sprak: 'sv', tz: TZ_DAG })).kod === A.kod, '/reg igen: samma kod för samma id');
  check((await post('/reg', { id: 'x', namn: 'A' })).status === 400, '/reg med trasigt id nekas');
  check((await post('/reg', { id: A.id, token: 'xyz' })).status === 400, '/reg med trasig pushkod nekas');
  check((await post('/reg', { id: A.id, namn: '<b>Foggy</b> Owl!!' })).kod === A.kod, '/reg tvättar smeknamnet');

  // ---- kompisar ----
  const v1 = await post('/van', { id: A.id, kod: B.kod });
  check(v1.ok && v1.vanner.length === 1 && v1.vanner[0].kod === B.kod && v1.vanner[0].namn === 'Amber Fox', '/van: A lägger till B och får listan');
  const bl = await get(`/vanner?id=${B.id}`);
  check(bl.kod === B.kod && bl.vanner.length === 1 && bl.vanner[0].kod === A.kod, 'relationen är ömsesidig (B ser A)');
  check(bl.vanner[0].namn === 'bFoggyb Owl', `smeknamnet är tvättat («${bl.vanner[0].namn}»)`);
  await post('/reg', { id: A.id, namn: 'Foggy Owl' });
  const f1 = await post('/van', { id: A.id, kod: '000000' });
  check(f1.ok === false && f1.fel === 'kod', "/van med fel kod → { ok:false, fel:'kod' }");
  check((await post('/van', { id: A.id, kod: A.kod })).fel === 'egen', "/van med egen kod → fel:'egen'");
  check((await post('/van', { id: crypto.randomUUID(), kod: A.kod })).fel === 'id', "/van från okänt id → fel:'id'");
  check((await post('/van', { id: A.id, kod: C.kod })).ok && (await post('/van', { id: A.id, kod: D.kod })).ok, 'A lägger till C och D');
  check((await post('/van', { id: B.id, kod: E.kod })).ok, 'B lägger till E');
  check((await post('/van', { id: A.id, kod: B.kod })).vanner.length === 3, '/van två gånger ger ingen dubblett');
  const al = await get(`/vanner?id=${A.id}&dag=${idag}`);
  check(al.kod === A.kod && al.vanner.length === 3, 'GET /vanner: A har tre kompisar');
  const b0 = al.vanner.find((x) => x.kod === B.kod);
  check(b0 && b0.inne === true && b0.kupa === '' && b0.rang === 1 && b0.streak === 2 && al.gavor === 0, 'kompisraden: namn, rang, streak, kupa = tom, inne = true; gavor = 0');
  check((await get('/vanner?id=kort')).status === 400, 'GET /vanner med trasigt id nekas');
  const ok0 = await get(`/vanner?id=${crypto.randomUUID()}`);
  check(ok0.kod === null && Array.isArray(ok0.vanner) && ok0.vanner.length === 0, 'GET /vanner med okänt id: tom lista');

  // ---- kupan (dagens läge) ----
  check((await post('/dag', { id: A.id, dag: '2020-01-01', kupa: '43DR1' })).fel === 'dag', "/dag med fel datum → fel:'dag'");
  check((await post('/dag', { id: A.id, dag: idag, streak: 5, rang: 203, kupa: '43DR142HO233PO1' })).ok, '/dag sparar kupan');
  const a2 = (await get(`/vanner?id=${B.id}&dag=${idag}`)).vanner.find((x) => x.kod === A.kod);
  check(a2 && a2.kupa === '43DR142HO233PO1' && a2.streak === 5 && a2.rang === 203, `B ser A:s kupa, streak och rang («${a2?.rang}»)`);
  await post('/dag', { id: A.id, dag: idag, kupa: '<script>' });
  check((await get(`/vanner?id=${B.id}`)).vanner.find((x) => x.kod === A.kod).kupa === '43DR142HO233PO1', 'trasig kupa godtas inte (den gamla står kvar)');

  // ---- svärmbin + push (torrkörd) ----
  const s1 = await post('/svarm', { id: A.id, kod: B.kod, nyckel, torr: true });
  check(s1.ok && s1.push === 'Foggy Owl sent you a swarm bee with pollen!', `A skickar ett svärmbi till B: push på engelska («${s1.push}»)`);
  check((await post('/svarm', { id: A.id, kod: B.kod, nyckel, torr: true })).fel === 'idag', "samma kompis två gånger samma dag → fel:'idag'");
  const s2 = await post('/svarm', { id: E.id, kod: B.kod, nyckel, torr: true });
  check(s2.ok && s2.push === null, 'E skickar också: B får gåvan men ingen andra push samma dag');
  const s3 = await post('/svarm', { id: A.id, kod: C.kod, nyckel, torr: true });
  check(s3.ok && s3.push === null, 'C får ingen push (tysta timmar hos C)');
  check((await post('/svarm', { id: A.id, kod: '000000' })).fel === 'kod', "svärmbi till någon som inte är kompis → fel:'kod'");
  check((await get(`/vanner?id=${B.id}`)).gavor === 2, 'B har två svärmbin som väntar');
  const t1 = await post('/svarm/ta', { id: B.id });
  check(t1.ok && t1.n === 2 && (await get(`/vanner?id=${B.id}`)).gavor === 0, 'B tar emot dem: n = 2, sedan 0 kvar');
  check((await post('/svarm/ta', { id: B.id })).n === 0, 'att ta emot igen ger 0');
  // svensk text: F (sv) är kompis med G
  const F = await ny('Misty Wren', 'sv', TZ_DAG, tok());
  const G = await ny('Copper Hare', 'en', TZ_DAG);
  await post('/van', { id: G.id, kod: F.kod });
  const s5 = await post('/svarm', { id: G.id, kod: F.kod, nyckel, torr: true });
  check(s5.push === 'Copper Hare skickade dig ett svärmbi med pollen!', `svensk text till F: «${s5.push}»`);

  // ---- ta bort en kompis ----
  check((await post('/van/bort', { id: A.id, kod: B.kod })).ok, '/van/bort svarar ok');
  check(!(await get(`/vanner?id=${A.id}`)).vanner.some((x) => x.kod === B.kod) && !(await get(`/vanner?id=${B.id}`)).vanner.some((x) => x.kod === A.kod), '… och relationen är borta åt båda håll');

  // ---- högst 30 kompisar ----
  const M = await ny('Crowded Raven', 'en', TZ_DAG);
  const manga = await Promise.all(Array.from({ length: 31 }, (_, i) => ny('Extra Rook', 'en', TZ_DAG)));
  let sista = null;
  for (const x of manga) sista = await post('/van', { id: x.id, kod: M.kod });
  check(sista.ok === false && sista.fel === 'full' && (await get(`/vanner?id=${M.id}`)).vanner.length === 30, "den 31:a kompisen nekas (fel:'full'), listan har 30");

  // ---- kom tillbaka-push (torrkörning av cronens plan, bara testkoderna) ----
  // F (pushkod, klockan 12 hos F nu) hörs inte av. Planen provas vid 17:30 hos F efter 3, 7 och 10 dagar.
  const kl1730 = (dagar) => { const t = new Date(nu + dagar * DAG); t.setUTCHours(0, 30, 0, 0); return t.getTime() + ((17 + TZ_DAG / 60 + 24) % 24) * H + DAG; };
  const koder = [F.kod, G.kod];
  const plan = async (vid) => (await post('/test/tillbaka', { nyckel, nu: vid, koder })).plan || [];
  check((await plan(nu + H)).length === 0, 'nyss sedd: ingen kom tillbaka-push');
  check((await plan(kl1730(3) + 5 * H)).length === 0, 'efter 3 dagar men 22:30 hos mottagaren: ingen push');
  const p3 = await plan(kl1730(3));
  check(p3.length === 1 && p3[0].kod === F.kod && p3[0].steg === 1 && p3[0].text.includes('Ängen'), `efter 3 dagar, 17:30: en push till F på svenska («${p3[0]?.text}»)`);
  check((await plan(kl1730(4))).length === 0, 'dagen efter: ingen ny push');
  const p7 = await plan(kl1730(7));
  check(p7.length === 1 && p7[0].kod === F.kod && p7[0].steg === 2, 'efter 7 dagar: den andra (sista) pushen');
  check((await plan(kl1730(11))).length === 0 && (await plan(kl1730(20))).length === 0, 'sedan tyst (dag 11 och dag 20)');
  check((await post('/test/tillbaka', { nyckel: 'fel', nu, koder })).status === 403, 'fel testnyckel nekas');
  await post('/reg', { id: F.id });
  const pN = await plan(kl1730(3));
  check(pN.length === 1 && pN[0].kod === F.kod && pN[0].steg === 1, 'ett besök nollställer räknaren (3-dagarspushen kan gå igen)');

  // ---- «en ny äng har öppnat» (1.1): en gång till den som inte spelat på 3 dagar ----
  const nyv = async (vid) => (await post('/test/nyvarld', { nyckel, nu: vid, koder })).plan || [];
  check((await nyv(nu + H)).length === 0, 'ny äng: nyss sedd får ingen push');
  const r3 = await post('/test/nyvarld', { nyckel, nu: kl1730(4), koder }), n3 = r3.plan || [];
  check(n3.length === 1 && n3[0].kod === F.kod && n3[0].text.includes('ny äng'), `ny äng: efter 3 dagar en push till F («${n3[0]?.text}»)`);
  check((await nyv(kl1730(5))).length === 0, 'ny äng: bara en gång');

  // ---- 1.2: pushen på spelarens språk (13 nya språk) ----
  await post('/reg', { id: F.id, sprak: 'de' });
  const pDe = await plan(kl1730(3));
  const de = 'Die Bienen summen am Flugloch. Die Wiese blüht.';
  check(pDe.length === 1 && pDe[0].text === de, `tysk spelare: kom tillbaka-pushen på tyska («${pDe[0]?.text}»)`);
  await post('/reg', { id: F.id, sprak: 'sv' });

  // ---- APNs på riktigt (påhittad pushkod) ----
  const a = (await post('/test/skicka', { nyckel, token: tok() })).apple || {};
  check(a.status === 400 && a.reason === 'BadDeviceToken', `Apple godtar nyckeln och JWT:n (svar ${a.status} ${a.reason})`);

  // ---- landningssidan och CORS ----
  const ls = await fetch(`${URL_}/v/${A.kod}`), html = await ls.text();
  check(ls.status === 200 && html.includes(`combhollow://v/${A.kod}`) && html.includes('Open Combhollow Hive') && html.includes('https://apps.apple.com/app/id6847474246'), 'GET /v/<kod>: landningssida med knappen och App Store-länken');
  check((await fetch(`${URL_}/v/abc`)).status === 404, 'GET /v/<trasig kod> → 404');
  const o1 = await fetch(URL_ + '/reg', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost', 'access-control-request-method': 'POST' } });
  check(o1.headers.get('access-control-allow-origin') === 'capacitor://localhost', 'CORS: capacitor://localhost släpps in');
  const o2 = await fetch(`${URL_}/vanner?id=${A.id}`, { headers: { origin: 'https://combhollow.8bitcat.io' } });
  check(o2.headers.get('access-control-allow-origin') === 'https://combhollow.8bitcat.io', 'CORS: https://combhollow.8bitcat.io släpps in');
  const o3 = await fetch(`${URL_}/vanner?id=${A.id}`, { headers: { origin: 'https://exempel.se' } });
  check(!o3.headers.get('access-control-allow-origin'), 'CORS: annan avsändare släpps inte in');
  check((await post('/finnsinte', { id: A.id })).status === 404, 'okänd adress → 404');
  // App Store Server Notifications V2: en påhittad (osignerad) återbetalning i sandlådan loggas
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const uuid = 'test-' + Date.now();
  const tr = `${b({ alg: 'ES256' })}.${b({ productId: 'io.eightbitcat.combhollowhive.nectar', transactionId: 't1', originalTransactionId: 't1', price: 990, currency: 'USD', storefront: 'SWE' })}.x`;
  const jws = `${b({ alg: 'ES256' })}.${b({ notificationType: 'REFUND', notificationUUID: uuid, data: { environment: 'Sandbox', signedTransactionInfo: tr } })}.x`;
  check((await post('/asn', { signedPayload: jws })).ok === true, 'ASN: återbetalning tas emot');
  check((await post('/asn', { signedPayload: 'skräp' })).status === 400, 'ASN: trasig signedPayload → 400');
  const la = await post('/test/asn', { nyckel });
  check(la.ok && la.rader.some((r) => r.uuid === uuid && r.typ === 'REFUND' && r.produkt.endsWith('.nectar') && r.land === 'SWE'), 'ASN: raden syns i köploggen');
  check((await post('/test/asn', { nyckel: 'fel' })).status === 403, 'ASN: köploggen kräver testnyckeln');
} catch (e) { check(false, 'testet kraschade: ' + (e?.stack || e)); }

// ---- städning ----
const st = await Promise.all(alla.map((id) => post('/bort', { id })));
check(st.every((r) => r.ok), `städat: ${alla.length} låtsasinstallationer borttagna`);
const kvar = await Promise.all(alla.slice(0, 5).map((id) => get(`/vanner?id=${id}`)));
check(kvar.every((r) => r.kod === null), '… och de finns inte kvar');
console.log(fel ? `SERVERTEST UNDERKÄNT (${fel})` : 'SERVERTEST GODKÄNT');
process.exit(fel ? 1 : 0);
