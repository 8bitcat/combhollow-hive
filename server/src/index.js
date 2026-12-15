// Combhollow Hive – servern (Cloudflare Worker + en SQLite-Durable Object + en cron, gratisnivån).
// Kompisar via sexsiffrig kod, dagens resultat, kompispush och kom tillbaka-push. Inget konto, ingen inloggning.
// Hela kontraktet står i README.md. Kort:
//   POST /reg       {id, namn, sprak, tz, token?, rang?, streak?}            → {kod}
//   POST /van       {id, kod}                                               → {ok, vanner} | {ok:false, fel:'kod'|'egen'|'full'|'id'}
//   POST /van/bort  {id, kod}                                               → {ok}
//   GET  /vanner?id=&dag=                                                   → {kod, vanner:[{kod, namn, rang, streak, idag, inne}]}
//   POST /dag       {id, dag, stjarnor, tips, ledtradar, streak, rang}      → {ok}   (+ push till kompisarna)
//   POST /bort      {id}                                                    → {ok}   (tar bort allt om installationen)
//   GET  /v/<kod>   landningssida för en delad kompislänk          GET /   → en rad text
//   POST /test/skicka {nyckel, token} · POST /test/tillbaka {nyckel, nu, koder:[]}   (bara med TEST_NYCKEL)
// Lagras: id, kod, smeknamn, språk, tidszon, pushkod, rang, streak, dagens resultat och när appen senast hördes av.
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

const TITEL = 'Combhollow Hive Motel';
const TEXT = {
  van: {
    en: (n, t) => `${n} survived night ${t} at the desk. Will you last until dawn?`,
    sv: (n, t) => `${n} klarade natt ${t} vid disken. Håller du till gryningen?`,
  },
  tillbaka: {
    en: () => 'The bell rings at the desk. A new guest is waiting in the fog.',
    sv: () => 'Det ringer i klockan vid disken. En ny gäst väntar i dimman.',
  },
  // utbyggnaden 1.1 (grundreglerna E6): en gång till spelare som slutat, när 1.1 ligger i App Store
  nyvarld: {
    en: () => 'The Lake Wing is open! Eight new nights on the ice are waiting at Combhollow Hive.',
    sv: () => 'Sjöflygeln har öppnat! Åtta nya nätter på isen väntar på Combhollow Hive.',
  },
};
// «Ny värld öppen»-pushen går ut först när App Store visar version NY_VARLD eller senare (kollas högst var 6:e timme)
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
// 1.2: pushen på de övriga 13 språken (tools/i18n/butik-<id>.json, {0} = namn, {1} = natt)
const PUSH13 = {
 "de": {
  "van": "{0} hat Nacht {1} am Tresen überstanden. Hältst du bis zum Morgengrauen durch?",
  "tillbaka": "Die Glocke am Tresen klingelt. Ein neuer Gast wartet im Nebel.",
  "nyvarld": "Der Seeflügel ist offen! Acht neue Nächte auf dem Eis warten in Combhollow Hive."
 },
 "fr": {
  "van": "{0} a survécu à la nuit {1} au comptoir. Tiendras-tu jusqu'à l'aube ?",
  "tillbaka": "La cloche sonne au comptoir. Un nouveau client attend dans le brouillard.",
  "nyvarld": "L'aile du lac est ouverte ! Huit nouvelles nuits sur la glace t'attendent à Combhollow Hive."
 },
 "es": {
  "van": "{0} sobrevivió a la noche {1} en el mostrador. ¿Aguantarás hasta el amanecer?",
  "tillbaka": "El timbre suena en el mostrador. Un huésped nuevo espera en la niebla.",
  "nyvarld": "¡El Ala del Lago está abierta! Ocho noches nuevas sobre el hielo te esperan en Combhollow Hive."
 },
 "it": {
  "van": "{0} ha superato la notte {1} al banco. Resisterai fino all'alba?",
  "tillbaka": "Il campanello suona al banco. Un nuovo ospite aspetta nella nebbia.",
  "nyvarld": "L'Ala del Lago è aperta! Otto nuove notti sul ghiaccio aspettano a Combhollow Hive."
 },
 "pt": {
  "van": "{0} sobreviveu à noite {1} no balcão. E você, aguenta até o amanhecer?",
  "tillbaka": "A campainha toca no balcão. Um hóspede novo espera na neblina.",
  "nyvarld": "A Ala do Lago está aberta! Oito noites novas no gelo esperam no Combhollow Hive."
 },
 "nl": {
  "van": "{0} overleefde nacht {1} aan de balie. Hou jij het vol tot de dageraad?",
  "tillbaka": "De bel gaat aan de balie. Een nieuwe gast wacht in de mist.",
  "nyvarld": "De Meervleugel is open! Acht nieuwe nachten op het ijs wachten in Combhollow Hive."
 },
 "nb": {
  "van": "{0} klarte natt {1} ved skranken. Holder du ut til daggry?",
  "tillbaka": "Klokka ringer ved skranken. En ny gjest venter i tåka.",
  "nyvarld": "Sjøfløyen er åpen! Åtte nye netter på isen venter på Combhollow Hive."
 },
 "da": {
  "van": "{0} klarede nat {1} ved disken. Holder du til daggry?",
  "tillbaka": "Klokken ringer ved disken. En ny gæst venter i tågen.",
  "nyvarld": "Søfløjen er åben! Otte nye nætter på isen venter på Combhollow Hive."
 },
 "fi": {
  "van": "{0} selvisi yöstä {1} pöydän ääressä. Kestätkö aamuun?",
  "tillbaka": "Pöydän kello soi. Uusi vieras odottaa sumussa.",
  "nyvarld": "Järvisiipi on auki! Kahdeksan uutta yötä jäällä odottaa Combhollow Hivella."
 },
 "pl": {
  "van": "{0} ma za sobą noc {1} przy ladzie. Dotrwasz do świtu?",
  "tillbaka": "Dzwonek przy ladzie dzwoni. We mgle czeka nowy gość.",
  "nyvarld": "Skrzydło Jeziora jest otwarte! W Combhollow Hive czeka osiem nowych nocy na lodzie."
 },
 "tr": {
  "van": "{0}, masada {1}. geceden sağ çıktı. Sen şafağa kadar dayanır mısın?",
  "tillbaka": "Masadaki zil çalıyor. Sisin içinde yeni bir misafir bekliyor.",
  "nyvarld": "Göl Kanadı açık! Combhollow Hive'de buzun üstünde sekiz yeni gece seni bekliyor."
 },
 "id": {
  "van": "{0} selamat melewati malam {1} di meja. Kuatkah kamu sampai fajar?",
  "tillbaka": "Bel di meja berdering. Tamu baru menunggu di dalam kabut.",
  "nyvarld": "Sayap Danau terbuka! Delapan malam baru di atas es menunggu di Combhollow Hive."
 },
 "cs": {
  "van": "{0}: noc {1} u pultu přežita. Vydržíš až do svítání?",
  "tillbaka": "U pultu zvoní zvonek. V mlze čeká nový host.",
  "nyvarld": "Jezerní křídlo je otevřené! V Combhollow Hive na ledě čeká osm nových nocí."
 }
};
const SPRAKEN = ['sv', 'en', ...Object.keys(PUSH13)];
const fyll = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => String(a[+i] ?? ''));
const text = (typ, sprak, ...a) => (TEXT[typ][sprak] ? TEXT[typ][sprak](...a) : PUSH13[sprak]?.[typ] ? fyll(PUSH13[sprak][typ], a) : TEXT[typ].en(...a));

// ---------- tvätt av indata ----------
const heltal = (v, min, max) => Math.max(min, Math.min(max, Math.round(+v || 0)));
const namnRen = (v) => String(v ?? '').replace(/[^\p{L}\p{N} '.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24);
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
      body: JSON.stringify({ aps: { alert: { title: TITEL, body }, sound: 'default' }, djup: 'dagens', typ }),
    });
    if (r.status === 200) return { status: 200 };
    const f = await r.json().catch(() => ({}));
    return { status: r.status, reason: f.reason || '' };
  } catch (e) { return { status: 0, reason: String(e) }; }
}
const borta = (r) => r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic|Unregistered/.test(r.reason || '');

const hubOf = (env) => env.HUB.get(env.HUB.idFromName('hub'));

// kompispush: listan kommer från hubben (som redan bokfört «en per mottagare och dag»)
async function kompisPush(env, namn, tips, lista) {
  const res = await Promise.all(lista.map((p) => skickaPush(env, p.token, text('van', p.sprak, namn, tips), 'van')));
  const bort = lista.filter((p, i) => borta(res[i])).map((p) => p.token);
  if (bort.length) await hubOf(env).glomToken(bort);
  return res;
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
  // Sjöflygeln har öppnat: en push till dem som inte spelat på 3 dagar (högst en gång per spelare, inom gratisnivåns anrop)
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
<meta name="apple-itunes-app" content="app-id=6847474246"><meta name="robots" content="noindex"><title>Combhollow Hive Motel</title>
<style>html,body{height:100%;margin:0}body{background:#0f1416;color:#d9e3c9;font:17px/1.5 ui-monospace,Menlo,monospace;display:flex;align-items:center;justify-content:center;text-align:center}
main{padding:32px 24px;max-width:360px}h1{font-size:28px;margin:0 0 8px;letter-spacing:.5px}p{margin:0 0 20px;color:#8a9a88}
.kod{font:700 34px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;color:#c8b45a;margin:0 0 28px}
a.knapp{display:block;background:#c8b45a;color:#0f1416;text-decoration:none;font-weight:700;padding:15px 20px;border-radius:12px;margin:0 0 18px}
a.lank{color:#d6544a;font-size:15px}</style></head><body><main>
<h1>Combhollow Hive Motel</h1><p>A fellow night porter wants to compare nights at the desk.</p>
<div class="kod">${kod}</div>
<a class="knapp" href="combhollow://v/${kod}">Open Combhollow Hive</a>
<a class="lank" href="${APPSTORE}">Don't have the game? Get it on the App Store</a>
</main></body></html>`;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), C = cors(req), sok = url.pathname.replace(/\/+$/, '') || '/';
    const svar = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...C } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: C });
    const hub = hubOf(env), nu = Date.now();
    if (req.method === 'POST') ctx.waitUntil(hub.vakt().catch(() => {}));

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (sok === '/') return new Response('Combhollow Hive Motel – the night desk is open.\n', { headers: { 'content-type': 'text/plain; charset=utf-8', ...C } });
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
      // torrkörning av «Sjöflygeln har öppnat» för testkoderna (skickar inget, men bokför)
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
      const p = {
        dag, stjarnor: heltal(d.stjarnor, 0, 9), tips: heltal(d.tips, 0, 99), ledtradar: heltal(d.ledtradar, 0, 99),
        streak: d.streak == null ? null : heltal(d.streak, 0, 99999), rang: d.rang == null ? null : rangRen(d.rang),
      };
      const r = await hub.dag(id, p, nu);
      if (!r.ok) return svar(r);
      if (test && d.torr) return svar({ ok: true, push: r.push.map((x) => ({ kod: x.kod, text: text('van', x.sprak, r.namn, p.tips) })) });
      if (r.push.length) ctx.waitUntil(kompisPush(env, r.namn, p.tips, r.push));
      return svar({ ok: true });
    }
    if (sok === '/bort') return svar(await hub.bort(id));
    return svar({ ok: false, fel: 'okänd adress' }, 404);
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tillbaka(env, ev.scheduledTime || Date.now())); },
};

// ---------- Hubben: allt i en SQLite-Durable Object ----------
// spelare  id (installationens uuid), kod (sex siffror), namn, sprak, tz, token, rang, streak,
//          sedd (ms, senast hörd), dag + stjarnor/tips/ledtradar/dag_t (senaste dagens fall),
//          vpush (lokalt datum för senaste kompispush), tb (0/1/2 = skickade kom tillbaka-push), tb_t
// vanner   (a, b) = två koder, en rad åt varje håll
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
    // nv = 1 när «Sjöflygeln har öppnat» skickats (1.1)
    try { this.sql.exec('ALTER TABLE spelare ADD COLUMN nv INTEGER NOT NULL DEFAULT 0'); } catch { /* finns redan */ }
  }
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
        id, r.kod, p.namn || 'Night Porter', p.sprak || 'en', p.tz || '0', p.rang, p.streak || 0, nu);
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
    return this.rader(`SELECT s.kod, s.namn, s.rang, s.streak, s.dag, s.stjarnor, s.tips, s.ledtradar, s.dag_t, s.sedd
      FROM vanner v JOIN spelare s ON s.kod = v.b WHERE v.a = ? ORDER BY v.t`, kod).map((s) => ({
      kod: s.kod, namn: s.namn, rang: s.rang ?? null, streak: s.streak,
      idag: s.dag && s.dag === dag ? { stjarnor: s.stjarnor, tips: s.tips, ledtradar: s.ledtradar, t: s.dag_t } : null,
      inne: nu - s.sedd < INNE,
    }));
  }
  vanner(id, dag, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id', kod: null, vanner: [] };
    return { kod: jag.kod, vanner: this.lista(jag.kod, dag || lokal(nu, jag.tz).dag, nu) };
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
  // sparar dagens resultat (första gången per dag) och svarar med vilka kompisar som ska få push
  dag(id, p, nu) {
    const jag = this.jag(id, nu);
    if (!jag) return { ok: false, fel: 'id' };
    this.sql.exec('UPDATE spelare SET streak = COALESCE(?, streak), rang = COALESCE(?, rang) WHERE id = ?', p.streak, p.rang, id);
    if (jag.dag && p.dag <= jag.dag) return { ok: true, namn: jag.namn, push: [] };
    this.sql.exec('UPDATE spelare SET dag = ?, stjarnor = ?, tips = ?, ledtradar = ?, dag_t = ? WHERE id = ?', p.dag, p.stjarnor, p.tips, p.ledtradar, nu, id);
    const push = [];
    for (const f of this.rader(`SELECT s.id, s.kod, s.token, s.sprak, s.tz, s.dag, s.vpush FROM vanner v JOIN spelare s ON s.kod = v.b
      WHERE v.a = ? AND s.token IS NOT NULL`, jag.kod)) {
      if (f.dag && f.dag >= p.dag) continue;          // har redan klarat natten i dag
      const l = lokal(nu, f.tz);
      if (l.h < 8 || l.h >= 22) continue;             // tysta timmar 22–08 hos mottagaren
      if (f.vpush === l.dag) continue;                // högst en kompispush per mottagare och dag
      this.sql.exec('UPDATE spelare SET vpush = ? WHERE id = ?', l.dag, f.id);
      push.push({ kod: f.kod, token: f.token, sprak: f.sprak });
    }
    return { ok: true, namn: jag.namn, push };
  }
  bort(id) {
    const r = this.rad('SELECT kod FROM spelare WHERE id = ?', id);
    if (r) { this.sql.exec('DELETE FROM vanner WHERE a = ? OR b = ?', r.kod, r.kod); this.sql.exec('DELETE FROM spelare WHERE id = ?', id); }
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
  // «Sjöflygeln har öppnat»: spelare som inte varit inne på 3 dagar (men inom 60), en gång, 17–20 i egen tid
  planNy(nu, bara) {
    return this.rader('SELECT kod, token, sprak, tz FROM spelare WHERE token IS NOT NULL AND nv = 0 AND sedd < ? AND sedd > ? ORDER BY sedd DESC LIMIT 2000', nu - TB1, nu - 60 * DAG)
      .filter((r) => !bara || bara.includes(r.kod))
      .filter((r) => { const h = lokal(nu, r.tz).h; return h >= 17 && h < 20; })
      .slice(0, PER_VARV);
  }
  nvKlart(koder) { for (const k of koder) this.sql.exec('UPDATE spelare SET nv = 1 WHERE kod = ?', k); }
  tbKlart(lista, nu) { for (const p of lista) this.sql.exec('UPDATE spelare SET tb = ?, tb_t = ? WHERE kod = ?', p.steg, nu, p.kod); }
}
