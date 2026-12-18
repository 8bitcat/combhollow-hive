// Combhollow Hive – servern (Cloudflare Worker + en SQLite-Durable Object + en cron, gratisnivån).
// Kompisar via sexsiffrig kod, kompisens kupa, svärmbin (gåva + push) och kom tillbaka-push. Inget konto, ingen inloggning.
// Hela kontraktet står i README.md. Kort:
//   POST /reg       {id, namn, sprak, tz, token?, rang?, streak?}            → {kod}
//   POST /van       {id, kod}                                               → {ok, vanner} | {ok:false, fel:'kod'|'egen'|'full'|'id'}
//   POST /van/bort  {id, kod}                                               → {ok}
//   GET  /vanner?id=&dag=                                                   → {kod, gavor, vanner:[{kod, namn, rang, streak, kupa, inne}]}
//   POST /dag       {id, dag, streak, rang, kupa}                           → {ok}
//   POST /svarm     {id, kod}                                               → {ok} | {ok:false, fel:'kod'|'idag'|'id'}  (+ push till kompisen)
//   POST /svarm/ta  {id}                                                    → {ok, n}
//   POST /bort      {id}                                                    → {ok}   (tar bort allt om installationen)
//   GET  /v/<kod>   landningssida för en delad kompislänk          GET /   → en rad text
//   POST /test/skicka {nyckel, token} · POST /test/tillbaka {nyckel, nu, koder:[]}   (bara med TEST_NYCKEL)
// Lagras: id, kod, smeknamn, språk, tidszon, pushkod, rang, streak, kupans celler, väntande svärmbin och när appen senast hördes av.
// Hemligheter: APNS_KEY (Apples .p8), TEST_NYCKEL. Variabler: TEAM_ID, APNS_KEY_ID, TOPIC.
import { DurableObject } from 'cloudflare:workers';

const APPSTORE = 'https://apps.apple.com/app/id6847474246';
const TILLATNA = new Set(['capacitor://localhost', 'https://combhollow.8bitcat.io']);
const LOKALT = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // utveckling i webbläsaren
function cors(req) {
  const o = req.headers.get('origin') || '';
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (TILLATNA.has(o) || LOKALT.test(o)) h['access-control-allow-origin'] = o;
  return h;
}

const ID_RE = /^[0-9A-Za-z-]{16,64}$/;
const KOD_RE = /^[0-9]{6}$/;
const TOKEN_RE = /^[0-9a-f]{64,200}$/i;
const DAG_RE = /^\d{4}-\d{2}-\d{2}$/;
const MIN = 60e3, H = 3600e3, DAG = 24 * H;
const MAX_VANNER = 30, INNE = 5 * MIN;
const TB1 = 3 * DAG, TB2 = 7 * DAG, GLOM = 180 * DAG;
const PER_VARV = 40; // gratisnivån: högst 50 utgående anrop per körning

const TITEL = 'Combhollow Hive';
const TEXT = {
  svarm: {
    en: (n) => `${n} sent you a swarm bee with pollen!`,
    sv: (n) => `${n} skickade dig ett svärmbi med pollen!`,
  },
  tillbaka: {
    en: () => 'The bees are buzzing at the entrance. The meadow is in bloom.',
    sv: () => 'Bina surrar vid ingången. Ängen blommar.',
  },
  // utbyggnaden 1.1 (grundreglerna E6): en gång till spelare som slutat, när 1.1 ligger i App Store
  nyvarld: {
    en: () => 'A new meadow is open! New flowers are waiting for your bees in Combhollow Hive.',
    sv: () => 'En ny äng har öppnat! Nya blommor väntar på dina bin i Combhollow Hive.',
  },
};
// «Ny äng öppen»-pushen går ut först när App Store visar version NY_VARLD eller senare (kollas högst var 6:e timme)
const NY_VARLD = '1.1', APP_ID = '6847474246';
let butik = { t: 0, ute: false };
const verNr = (v) => String(v || '0').split('.').map((x) => +x || 0);
const minst = (v, m) => { const a = verNr(v), b = verNr(m); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return true; };
async function nyVarldUte(nu, env) {
  if (env?.NY_VARLD_NU === '1') return true;   // bara för proven (wrangler dev)
  if (butik.ute || nu - butik.t < 6 * H) return butik.ute;
  butik.t = nu;
  try { const j = await (await fetch(`https://itunes.apple.com/lookup?id=${APP_ID}&country=us`)).json(); butik.ute = minst(j?.results?.[0]?.version, NY_VARLD); } catch { /* försök igen senare */ }
  return butik.ute;
}
// pushen på de övriga 13 språken ({0} = namn)
const PUSH13 = {
 "de": {
  "svarm": "{0} hat dir eine Schwarmbiene mit Pollen geschickt!",
  "tillbaka": "Die Bienen summen am Flugloch. Die Wiese blüht.",
  "nyvarld": "Eine neue Wiese ist offen! Neue Blumen warten in Combhollow Hive auf deine Bienen."
 },
 "fr": {
  "svarm": "{0} t'a envoyé une abeille d'essaim chargée de pollen !",
  "tillbaka": "Les abeilles bourdonnent à l'entrée. La prairie est en fleurs.",
  "nyvarld": "Une nouvelle prairie est ouverte ! De nouvelles fleurs attendent tes abeilles dans Combhollow Hive."
 },
 "es": {
  "svarm": "¡{0} te ha enviado una abeja de enjambre con polen!",
  "tillbaka": "Las abejas zumban en la entrada. El prado está en flor.",
  "nyvarld": "¡Hay un prado nuevo abierto! Flores nuevas esperan a tus abejas en Combhollow Hive."
 },
 "it": {
  "svarm": "{0} ti ha mandato un'ape dello sciame con del polline!",
  "tillbaka": "Le api ronzano all'ingresso. Il prato è in fiore.",
  "nyvarld": "Un nuovo prato è aperto! Nuovi fiori aspettano le tue api in Combhollow Hive."
 },
 "pt": {
  "svarm": "{0} enviou-lhe uma abelha de enxame com pólen!",
  "tillbaka": "As abelhas zumbem na entrada. O prado está florido.",
  "nyvarld": "Um novo prado está aberto! Novas flores esperam as suas abelhas em Combhollow Hive."
 },
 "nl": {
  "svarm": "{0} heeft je een zwermbij met stuifmeel gestuurd!",
  "tillbaka": "De bijen zoemen bij de ingang. De weide staat in bloei.",
  "nyvarld": "Er is een nieuwe weide open! Nieuwe bloemen wachten op je bijen in Combhollow Hive."
 },
 "nb": {
  "svarm": "{0} sendte deg en sverm-bie med pollen!",
  "tillbaka": "Biene surrer ved inngangen. Enga blomstrer.",
  "nyvarld": "En ny eng er åpen! Nye blomster venter på biene dine i Combhollow Hive."
 },
 "da": {
  "svarm": "{0} har sendt dig en sværmbi med pollen!",
  "tillbaka": "Bierne summer ved indgangen. Engen blomstrer.",
  "nyvarld": "En ny eng er åben! Nye blomster venter på dine bier i Combhollow Hive."
 },
 "fi": {
  "svarm": "{0} lähetti sinulle parvimehiläisen ja siitepölyä!",
  "tillbaka": "Mehiläiset surisevat lentoaukolla. Niitty kukkii.",
  "nyvarld": "Uusi niitty on auki! Uudet kukat odottavat mehiläisiäsi Combhollow Hivessa."
 },
 "pl": {
  "svarm": "{0} wysłał(a) ci pszczołę z roju z pyłkiem!",
  "tillbaka": "Pszczoły brzęczą przy wylocie. Łąka kwitnie.",
  "nyvarld": "Nowa łąka jest otwarta! Nowe kwiaty czekają na twoje pszczoły w Combhollow Hive."
 },
 "tr": {
  "svarm": "{0} sana polenli bir oğul arısı gönderdi!",
  "tillbaka": "Arılar girişte vızıldıyor. Çayır çiçek açtı.",
  "nyvarld": "Yeni bir çayır açıldı! Combhollow Hive'da yeni çiçekler arılarını bekliyor."
 },
 "id": {
  "svarm": "{0} mengirimimu seekor lebah kawanan berisi serbuk sari!",
  "tillbaka": "Lebah berdengung di pintu sarang. Padang sedang berbunga.",
  "nyvarld": "Padang baru terbuka! Bunga-bunga baru menunggu lebahmu di Combhollow Hive."
 },
 "cs": {
  "svarm": "{0} ti poslal(a) včelu z roje s pylem!",
  "tillbaka": "Včely bzučí u česna. Louka kvete.",
  "nyvarld": "Nová louka je otevřená! V Combhollow Hive čekají na tvé včely nové květy."
 }
};
const SPRAKEN = ['sv', 'en', ...Object.keys(PUSH13)];
const fyll = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => String(a[+i] ?? ''));
const text = (typ, sprak, ...a) => (TEXT[typ][sprak] ? TEXT[typ][sprak](...a) : PUSH13[sprak]?.[typ] ? fyll(PUSH13[sprak][typ], a) : TEXT[typ].en(...a));

// ---------- tvätt av indata ----------
const heltal = (v, min, max) => Math.max(min, Math.min(max, Math.round(+v || 0)));
const namnRen = (v) => String(v ?? '').replace(/[^\p{L}\p{N} '.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
const kupaRen = (v) => (/^[0-9A-Z]{0,400}$/.test(String(v ?? '')) ? String(v) : null);
function rangRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return heltal(v, 0, 9999);
  if (typeof v === 'string') return namnRen(v) || null;
  return null;
}
// tz: IANA-namn («Europe/Stockholm») eller Date.getTimezoneOffset() i minuter (UTC − lokal)
function tzRen(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return String(heltal(v, -840, 720));
  const s = String(v ?? '');
  if (s.length <= 40 && /^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(s)) {
    try { new Intl.DateTimeFormat('en-CA', { timeZone: s }); return s; } catch { /* okänd zon */ }
  }
  return '0';
}
// mottagarens lokala timme och datum
function lokal(nu, tz) {
  if (!/^-?\d+$/.test(tz || '')) {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(nu));
      const g = (t) => p.find((x) => x.type === t).value;
      return { h: +g('hour') % 24, dag: `${g('year')}-${g('month')}-${g('day')}` };
    } catch { tz = '0'; }
  }
  const d = new Date(nu - +tz * 60000);
  return { h: d.getUTCHours(), dag: d.toISOString().slice(0, 10) };
}
// dagens fall följer spelarens kalenderdag: godta UTC-dagen ± 1
const dagOk = (dag, nu) => DAG_RE.test(dag) && [-1, 0, 1].some((k) => new Date(nu + k * DAG).toISOString().slice(0, 10) === dag);

// ---------- APNs (samma upplägg som School Tycoon och Earn Your Time) ----------
let jwt = null, jwtT = 0;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function apnsJwt(env) {
  const s = Math.floor(Date.now() / 1000);
  if (jwt && s - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const h = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), k = enc({ iss: env.TEAM_ID, iat: s });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${h}.${k}`));
  jwt = `${h}.${k}.${b64u(sig)}`; jwtT = s;
  return jwt;
}
async function skickaPush(env, token, body, typ) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen APNS_KEY' };
  try {
    const r = await fetch(`https://api.push.apple.com/3/device/${token}`, {
      method: 'POST',
      headers: {
        authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC, 'apns-push-type': 'alert', 'apns-priority': '5',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 6 * 3600), 'apns-collapse-id': typ, 'content-type': 'application/json',
      },
      body: JSON.stringify({ aps: { alert: { title: TITEL, body }, sound: 'default' }, djup: 'kupa', typ }),
    });
    if (r.status === 200) return { status: 200 };
    const f = await r.json().catch(() => ({}));
    return { status: r.status, reason: f.reason || '' };
  } catch (e) { return { status: 0, reason: String(e) }; }
}
const borta = (r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '');

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'));

// svärmbi-push till en kompis (hubben har redan bokfört «en per mottagare och dag» och tysta timmar)
async function svarmPush(env, namn, p) {
  const r = await skickaPush(env, p.token, text('svarm', p.sprak, namn), 'svarm');
  if (borta(r)) await hubOf(env).glomToken([p.token]);
  return r;
}
// kom tillbaka-push (cron): en gång efter 3 dagar utan besök, en gång efter 7, sedan tyst
// (Cloudflares gratisnivå har bara 5 cron per konto, så hubben väcker sig själv med ett alarm var 20:e minut och anropar
// den här funktionen med sig själv som hub.)
async function tillbaka(env, nu, hub = hubOf(env)) {
  await hub.rensa(nu);
  const lista = await hub.plan(nu, null);
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('tillbaka', p.sprak), 'tillbaka')));
  await hub.tbKlart(lista.filter((p, i) => res[i].status === 200).map((p) => ({ kod: p.kod, steg: p.steg })), nu);
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  // en ny äng har öppnat: en push till dem som inte spelat på 3 dagar (högst en gång per spelare, inom gratisnivåns anrop)
  const plats = PER_VARV - lista.length - 1;
  if (plats > 0 && await nyVarldUte(nu, env)) {
    const ny = (await hub.planNy(nu)).filter((p) => !lista.some((q) => q.kod === p.kod)).slice(0, plats);
    const r2 = await Promise.all(ny.map((p) => skickaPush(env, p.token, text('nyvarld', p.sprak), 'nyvarld')));
    await hub.nvKlart(ny.filter((p, i) => r2[i].status === 200 || borta(r2[i])).map((p) => p.kod));
    bort.push(...ny.filter((p, i) => borta(r2[i])).map((p) => p.token));
  }
  if (bort.length) await hub.glomToken(bort);
}

function landning(kod) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="apple-itunes-app" content="app-id=6847474246"><meta name="robots" content="noindex"><title>Combhollow Hive</title>
<style>html,body{height:100%;margin:0}body{background:#3a2414;color:#fbe7a1;font:17px/1.5 ui-monospace,Menlo,monospace;display:flex;align-items:center;justify-content:center;text-align:center}
main{padding:32px 24px;max-width:360px}h1{font-size:28px;margin:0 0 8px;letter-spacing:.5px}p{margin:0 0 20px;color:#d9b77a}
.kod{font:700 34px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;color:#f2b134;margin:0 0 28px}
a.knapp{display:block;background:#f2b134;color:#3a2414;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;margin:0 0 18px}
a.lank{color:#7fb069;font-size:15px}</style></head><body><main>
<h1>Combhollow Hive</h1><p>A friend wants you to visit their bee hive and trade swarm bees.</p>
<div class="kod">${kod}</div>
<a class="knapp" href="combhollow://v/${kod}">Open Combhollow Hive</a>
<a class="lank" href="${APPSTORE}">Don't have the game? Get it on the App Store</a>
</main></body></html>`;
}

// ---------- App Store Server Notifications V2 ----------
const b64url = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); };
const jwsBody = (jws) => { const p = String(jws || '').split('.'); if (p.length !== 3) return null; try { return JSON.parse(b64url(p[1])); } catch { return null; } };
function asnLas(text) {
  let d; try { d = JSON.parse(text); } catch { return null; }
  const p = jwsBody(d && d.signedPayload);
  if (!p || typeof p.notificationType !== 'string') return null;
  const tr = jwsBody(p.data && p.data.signedTransactionInfo) || {};
  const s = (v, n = 80) => (v == null ? null : String(v).slice(0, n));
  return { uuid: s(p.notificationUUID), typ: s(p.notificationType, 40), sub: s(p.subtype, 40), miljo: s(p.data && p.data.environment, 20),
    produkt: s(tr.productId), trans: s(tr.transactionId), orig: s(tr.originalTransactionId), pris: Number.isFinite(+tr.price) ? +tr.price : null, valuta: s(tr.currency, 3), land: s(tr.storefront, 3) };
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), C = cors(req), sok = url.pathname.replace(/\/+$/, '') || '/';
    const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...C } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: C });
    const hub = hubOf(env), nu = Date.now();
    if (req.method === 'POST') ctx.waitUntil(hub.vakt().catch(() => {}));

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (sok === '/') return new Response('Combhollow Hive – the hive is humming.\n', { headers: { 'content-type': 'text/plain; charset=utf-8', ...C } });
      if (sok.startsWith('/v/')) {
        const kod = sok.slice(3);
        if (!KOD_RE.test(kod)) return new Response('Not found\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
        return new Response(landning(kod), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
      }
      if (sok === '/vanner') {
        const id = url.searchParams.get('id') || '', dag = url.searchParams.get('dag') || '';
        if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id', kod: null, vanner: [] }, 400);
        return svar(await hub.vanner(id, dagOk(dag, nu) ? dag : null, nu));
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }
    if (req.method !== 'POST') return svar({ ok: false, fel: 'metod' }, 405);

    // App Store Server Notifications V2 (G6): köp och återbetalningar loggas. Signaturkedjan verifieras inte än,
    // därför ger raden aldrig något i spelet – den är bara bokföring (BESLUT.md).
    if (sok === '/asn') {
      const t = await req.text();
      if (t.length > 60000) return svar({ ok: false }, 413);
      const n = asnLas(t);
      if (!n) return svar({ ok: false }, 400);
      await hub.asn(n, nu);
      return svar({ ok: true });
    }
    if (sok === '/test/asn') {
      let k = {}; try { k = JSON.parse(await req.text()); } catch { /* tomt */ }
      if (!env.TEST_NYCKEL || k.nyckel !== env.TEST_NYCKEL) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      return svar({ ok: true, rader: await hub.asnLista() });
    }

    let d;
    try { const t = await req.text(); if (t.length > 4000) return svar({ ok: false, fel: 'för stort' }, 413); d = JSON.parse(t); } catch { return svar({ ok: false, fel: 'trasig JSON' }, 400); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return svar({ ok: false, fel: 'trasig JSON' }, 400);
    const test = !!env.TEST_NYCKEL && typeof d.nyckel === 'string' && d.nyckel === env.TEST_NYCKEL;

    if (sok.startsWith('/test/')) {
      if (!test) return svar({ ok: false, fel: 'fel nyckel' }, 403);
      if (sok === '/test/skicka') {
        const tok = String(d.token || '');
        if (!TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        return svar({ ok: true, apple: await skickaPush(env, tok, text('tillbaka', d.sprak), 'tillbaka') });
      }
      // torrkörning av cronens plan vid tiden `nu`, bara för de uppräknade testkoderna (skickar inget, men bokför)
      if (sok === '/test/tillbaka') {
        const koder = (Array.isArray(d.koder) ? d.koder : []).map(String).filter((k) => KOD_RE.test(k));
        const vid = +d.nu || nu, lista = koder.length ? await hub.plan(vid, koder) : [];
        await hub.tbKlart(lista.map((p) => ({ kod: p.kod, steg: p.steg })), vid);
        return svar({ ok: true, plan: lista.map((p) => ({ kod: p.kod, steg: p.steg, text: text('tillbaka', p.sprak) })) });
      }
      // torrkörning av «en ny äng har öppnat» för testkoderna (skickar inget, men bokför)
      if (sok === '/test/nyvarld') {
        const koder = (Array.isArray(d.koder) ? d.koder : []).map(String).filter((k) => KOD_RE.test(k));
        const vid = +d.nu || nu, lista = koder.length ? await hub.planNy(vid, koder) : [];
        await hub.nvKlart(lista.map((p) => p.kod));
        return svar({ ok: true, plan: lista.map((p) => ({ kod: p.kod, text: text('nyvarld', p.sprak) })) });
      }
      return svar({ ok: false, fel: 'okänd adress' }, 404);
    }

    const id = String(d.id || '');
    if (!ID_RE.test(id)) return svar({ ok: false, fel: 'id' }, 400);

    if (sok === '/reg') {
      const p = {
        namn: d.namn == null ? null : namnRen(d.namn) || null,
        sprak: d.sprak == null ? null : SPRAKEN.find((l) => String(d.sprak).toLowerCase().startsWith(l)) || 'en',
        tz: d.tz == null ? null : tzRen(d.tz),
        rang: d.rang == null ? null : rangRen(d.rang),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999),
      };
      // token: utelämnad = oförändrad, null/'' = notiserna avstängda, annars APNs-koden
      if ('token' in d) {
        const tok = String(d.token || '');
        if (tok && !TOKEN_RE.test(tok)) return svar({ ok: false, fel: 'token' }, 400);
        p.token = tok ? tok.toLowerCase() : '';
      }
      return svar(await hub.reg(id, p, nu));
    }
    if (sok === '/van' || sok === '/van/bort') {
      const kod = String(d.kod ?? '').replace(/\D/g, '');
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      return svar(sok === '/van' ? await hub.van(id, kod, nu) : await hub.vanBort(id, kod, nu));
    }
    if (sok === '/dag') {
      const dag = String(d.dag || '');
      if (!dagOk(dag, nu)) return svar({ ok: false, fel: 'dag' });
      const p = { dag, streak: d.streak == null ? null : heltal(d.streak, 0, 99999), rang: d.rang == null ? null : rangRen(d.rang), kupa: d.kupa == null ? null : kupaRen(d.kupa),
        // veckans honungstävling (1.0.7): honung insamlad under veckan vk (ISO-vecka «2026-W51»)
        vh: d.vh == null ? null : heltal(d.vh, 0, 1e9), vk: /^\d{4}-W\d{2}$/.test(String(d.vk || '')) ? String(d.vk) : null };
      return svar(await hub.dag(id, p, nu));
    }
    if (sok === '/svarm') {
      const kod = String(d.kod ?? '').replace(/\D/g, '');
      if (!KOD_RE.test(kod)) return svar({ ok: false, fel: 'kod' });
      const r = await hub.svarm(id, kod, nu);
      if (!r.ok) return svar(r);
      if (test && d.torr) return svar({ ok: true, push: r.push ? text('svarm', r.push.sprak, r.namn) : null });
      if (r.push) ctx.waitUntil(svarmPush(env, r.namn, r.push));
      return svar({ ok: true });
    }
    if (sok === '/svarm/ta') return svar(await hub.taSvarm(id, nu));
    if (sok === '/bort') return svar(await hub.bort(id));
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tillbaka(env, ev.scheduledTime || Date.now())); },
};

// ---------- Hubben: allt i en SQLite-Durable Object ----------
// spelare  id (installationens uuid), kod (sex siffror), namn, sprak, tz, token, rang, streak,
//          sedd (ms, senast hörd), dag (senast rapporterad), kupa (cellerna som text), gavor (väntande svärmbin),
//          vpush (lokalt datum för senaste svärmbi-push), tb (0/1/2 = skickade kom tillbaka-push), tb_t
// vanner   (a, b) = två koder, en rad åt varje håll
// svarm    (fran, till, dag) = ett svärmbi per avsändare, mottagare och dag
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spelare (id TEXT PRIMARY KEY, kod TEXT NOT NULL UNIQUE, namn TEXT NOT NULL, sprak TEXT NOT NULL, tz TEXT NOT NULL,
        token TEXT, rang, streak INTEGER NOT NULL DEFAULT 0, sedd INTEGER NOT NULL, dag TEXT, stjarnor INTEGER, tips INTEGER, ledtradar INTEGER, dag_t INTEGER,
        vpush TEXT, tb INTEGER NOT NULL DEFAULT 0, tb_t INTEGER);
      CREATE INDEX IF NOT EXISTS spelare_sedd ON spelare (sedd);
      CREATE INDEX IF NOT EXISTS spelare_token ON spelare (token);
      CREATE TABLE IF NOT EXISTS vanner (a TEXT NOT NULL, b TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (a, b));`);
    // nv = 1 när «en ny äng har öppnat» skickats (1.1)
    for (const k of ['nv INTEGER NOT NULL DEFAULT 0', 'kupa TEXT', 'gavor INTEGER NOT NULL DEFAULT 0', 'vh INTEGER', 'vk TEXT']) { try { this.sql.exec(`ALTER TABLE spelare ADD COLUMN ${k}`); } catch { /* finns redan */ } }
    this.sql.exec('CREATE TABLE IF NOT EXISTS svarm (fran TEXT NOT NULL, till TEXT NOT NULL, dag TEXT NOT NULL, PRIMARY KEY (fran, till, dag))');
    this.sql.exec(`CREATE TABLE IF NOT EXISTS kop (uuid TEXT PRIMARY KEY, t INTEGER NOT NULL, typ TEXT, sub TEXT, miljo TEXT, produkt TEXT,
      trans TEXT, orig TEXT, pris REAL, valuta TEXT, land TEXT)`);
  }
  async asn(n, nu) {
    this.sql.exec('INSERT OR IGNORE INTO kop (uuid, t, typ, sub, miljo, produkt, trans, orig, pris, valuta, land) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      n.uuid || ('x' + nu), nu, n.typ, n.sub, n.miljo, n.produkt, n.trans, n.orig, n.pris, n.valuta, n.land);
    // håll tabellen liten: högst 5000 rader
    this.sql.exec('DELETE FROM kop WHERE uuid IN (SELECT uuid FROM kop ORDER BY t DESC LIMIT -1 OFFSET 5000)');
    return true;
  }
  async asnLista() { return this.rader('SELECT * FROM kop ORDER BY t DESC LIMIT 50'); }
  // kom tillbaka-push var 20:e minut via Durable Objects alarm (i stället för cron)
  async vakt() { if ((await this.ctx.storage.getAlarm()) == null) await this.ctx.storage.setAlarm(Date.now() + MIN); return true; }
  async alarm() {
    try { await tillbaka(this.env, Date.now(), this); }
    finally { await this.ctx.storage.setAlarm(Date.now() + 20 * MIN); }
  }
  rader(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  rad(q, ...a) { return this.rader(q, ...a)[0] || null; }
  // den som anropar: slår upp raden och noterar besöket (nollställer kom tillbaka-räknaren)
  jag(id, nu) {
    const r = this.rad('SELECT * FROM spelare WHERE id = ?', id);
    if (r && (nu - r.sedd > MIN || r.tb)) this.sql.exec('UPDATE spelare SET sedd = ?, tb = 0, tb_t = NULL WHERE id = ?', nu, id);
    return r;
  }
  nyKod() {
    const b = new Uint32Array(1);
    for (let i = 0; i < 200; i++) {
      crypto.getRandomValues(b);
      const k = String(100000 + (b[0] % 900000));
      if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', k)) return k;
    }
    throw new Error('inga lediga koder');
  }
  reg(id, p, nu) {
    let r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (!r) {
      r = { kod: this.nyKod() };
      this.sql.exec('INSERT INTO spelare (id, kod, namn, sprak, tz, rang, streak, sedd) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        id, r.kod, p.namn || 'Busy Bee', p.sprak || 'en', p.tz || '0', p.rang, p.streak || 0, nu);
    } else {
      this.sql.exec(`UPDATE spelare SET namn = COALESCE(?, namn), sprak = COALESCE(?, sprak), tz = COALESCE(?, tz), rang = COALESCE(?, rang),
        streak = COALESCE(?, streak), sedd = ?, tb = 0, tb_t = NULL WHERE id = ?`, p.namn, p.sprak, p.tz, p.rang, p.streak, nu, id);
    }
    if (p.token !== undefined) {
      if (p.token) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ? AND id <> ?', p.token, id); // en telefon = en spelare
      this.sql.exec('UPDATE spelare SET token = ? WHERE id = ?', p.token || null, id);
    }
    return { kod: r.kod };
  }
  antal(kod) { return this.rad('SELECT COUNT(*) AS n FROM vanner WHERE a = ?', kod).n; }
  lista(kod, dag, nu) {
    return this.rader(`SELECT s.kod, s.namn, s.rang, s.streak, s.kupa, s.sedd, s.vh, s.vk
      FROM vanner v JOIN spelare s ON s.kod = v.b WHERE v.a = ? ORDER BY v.t`, kod).map((s) => ({
      kod: s.kod, namn: s.namn, rang: s.rang ?? null, streak: s.streak, kupa: s.kupa || '',
      inne: nu - s.sedd < INNE, vh: s.vh ?? 0, vk: s.vk || '',
    }));
  }
  vanner(id, dag, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', kod: null, vanner: [] };
    return { kod: jag.kod, gavor: jag.gavor | 0, vanner: this.lista(jag.kod, dag || lokal(nu, jag.tz).dag, nu) };
  }
  van(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (kod === jag.kod) return { ok: false, fel: 'egen' };
    if (!this.rad('SELECT 1 AS x FROM spelare WHERE kod = ?', kod)) return { ok: false, fel: 'kod' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, kod)) {
      if (this.antal(jag.kod) >= MAX_VANNER || this.antal(kod) >= MAX_VANNER) return { ok: false, fel: 'full' };
      this.sql.exec('INSERT OR IGNORE INTO vanner (a, b, t) VALUES (?, ?, ?), (?, ?, ?)', jag.kod, kod, nu, kod, jag.kod, nu);
    }
    return { ok: true, vanner: this.lista(jag.kod, lokal(nu, jag.tz).dag, nu) };
  }
  vanBort(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('DELETE FROM vanner WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', jag.kod, kod, kod, jag.kod);
    return { ok: true };
  }
  // senaste läget: rang, streak och kupans celler (kompisarna ritar kupan)
  dag(id, p, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET streak = COALESCE(?, streak), rang = COALESCE(?, rang), kupa = COALESCE(?, kupa), dag = ?, vh = COALESCE(?, vh), vk = COALESCE(?, vk) WHERE id = ?', p.streak, p.rang, p.kupa, p.dag, p.vh ?? null, p.vk ?? null, id);
    return { ok: true };
  }
  // ett svärmbi till en kompis: ett per avsändare, mottagare och dag. Mottagaren får högst 20 väntande och en push per dag.
  svarm(id, kod, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    if (!this.rad('SELECT 1 AS x FROM vanner WHERE a = ? AND b = ?', jag.kod, kod)) return { ok: false, fel: 'kod' };
    const dag = lokal(nu, jag.tz).dag;
    if (this.rad('SELECT 1 AS x FROM svarm WHERE fran = ? AND till = ? AND dag = ?', jag.kod, kod, dag)) return { ok: false, fel: 'idag' };
    this.sql.exec('INSERT INTO svarm (fran, till, dag) VALUES (?, ?, ?)', jag.kod, kod, dag);
    this.sql.exec('DELETE FROM svarm WHERE dag < ?', new Date(nu - 3 * DAG).toISOString().slice(0, 10));
    this.sql.exec('UPDATE spelare SET gavor = MIN(20, gavor + 1) WHERE kod = ?', kod);
    const f = this.rad('SELECT id, token, sprak, tz, vpush FROM spelare WHERE kod = ?', kod);
    let push = null;
    if (f?.token) {
      const l = lokal(nu, f.tz);
      if (l.h >= 8 && l.h < 21 && f.vpush !== l.dag) { this.sql.exec('UPDATE spelare SET vpush = ? WHERE id = ?', l.dag, f.id); push = { token: f.token, sprak: f.sprak }; }
    }
    return { ok: true, namn: jag.namn, push };
  }
  taSvarm(id, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', n: 0 };
    this.sql.exec('UPDATE spelare SET gavor = 0 WHERE id = ?', id);
    return { ok: true, n: jag.gavor | 0 };
  }
  bort(id) {
    const r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (r) { this.sql.exec('DELETE FROM vanner WHERE a = ? OR b = ?', r.kod, r.kod); this.sql.exec('DELETE FROM svarm WHERE fran = ? OR till = ?', r.kod, r.kod); this.sql.exec('DELETE FROM spelare WHERE id = ?', id); }
    return { ok: true };
  }
  glomToken(tokens) { for (const t of tokens) this.sql.exec('UPDATE spelare SET token = NULL WHERE token = ?', t); }
  // installationer som varit tysta i ett halvår glöms helt (vi sparar inte mer än funktionen kräver)
  rensa(nu) {
    this.sql.exec('DELETE FROM vanner WHERE a IN (SELECT kod FROM spelare WHERE sedd < ?) OR b IN (SELECT kod FROM spelare WHERE sedd < ?)', nu - GLOM, nu - GLOM);
    this.sql.exec('DELETE FROM spelare WHERE sedd < ?', nu - GLOM);
  }
  // kom tillbaka: steg 1 efter 3 dagar utan besök, steg 2 efter 7, sedan tyst. Bara 17–20 i mottagarens egen tid.
  plan(nu, bara) {
    return this.rader(`SELECT kod, token, sprak, tz, sedd, tb FROM spelare WHERE token IS NOT NULL AND tb < 2 AND sedd < ?
      AND (tb_t IS NULL OR tb_t < ?) ORDER BY sedd LIMIT 2000`, nu - TB1, nu - TB1)
      .filter((r) => !bara || bara.includes(r.kod))
      .map((r) => ({ kod: r.kod, token: r.token, sprak: r.sprak, tz: r.tz, steg: nu - r.sedd >= TB2 ? 2 : 1, tb: r.tb }))
      .filter((r) => r.steg > r.tb)
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  // «en ny äng har öppnat»: spelare som inte varit inne på 3 dagar (men inom 60), en gång, 17–20 i egen tid
  planNy(nu, bara) {
    return this.rader('SELECT kod, token, sprak, tz FROM spelare WHERE token IS NOT NULL AND nv = 0 AND sedd < ? AND sedd > ? ORDER BY sedd DESC LIMIT 2000', nu - TB1, nu - 60 * DAG)
      .filter((r) => !bara || bara.includes(r.kod))
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  nvKlart(koder) { for (const k of koder) this.sql.exec('UPDATE spelare SET nv = 1 WHERE kod = ?', k); }
  tbKlart(lista, nu) { for (const p of lista) this.sql.exec('UPDATE spelare SET tb = ?, tb_t = ? WHERE kod = ?', p.steg, nu, p.kod); }
}
