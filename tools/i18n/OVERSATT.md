# Översättning av Combhollow Hive Motel: Night Desk (1.2) – instruktion till översättaren

Spelet: ett mysigt skräckspel i pixelgrafik. Det är 1986 och du är nattportier på ett motell vid en dimmig sjö.
Gäster ringer på klockan vid disken. Du granskar legitimation, bokning och kvällens regler och ger nyckel eller
säger «No Vacancy». Gäster som bryter mot en regel är inte människor. Tonen är lågmäld, lite kuslig och varm, aldrig
blodig. Spelaren tilltalas med «du» (informellt du-tilltal där språket har det, t.ex. du/tu/tú/du/sen/kamu/ty).

## Två filer per språk (<id> = de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs)

1. `js/i18n/<id>.js` med spelets alla texter:
   ```js
   // Combhollow Hive – <språk>. Nyckel = engelska texten i spelet (tools/i18n/kallor.json).
   export default {
     "Settings": "…",
     …
   };
   ```
   - Källan är `tools/i18n/kallor.json`: varje rad har `en` (nyckeln, kopieras exakt), `sv` (svenska, hjälper med
     betydelsen) och `var` (fil:rad, läs koden där om du är osäker på var texten syns).
   - **Alla** 483 nycklar ska finnas. Nyckeln ändras aldrig, inte ens ett mellanslag.
   - Använd JSON-strängar (dubbla citattecken, `\"` och `\n` escapade).
2. `tools/i18n/butik-<id>.json` med samma form som `tools/i18n/butik.json` (butikstexter, köp, Game Center, push).

## Regler

- **Platshållare** `{0}`, `{1}` behålls exakt, och lika många `\n` som i engelskan (radbrytningar).
- **VERSALER** i engelskan → versaler i översättningen (rubriker, knappar som «DAILY GUEST»).
- **Korta texter är knappar och etiketter.** Skärmen är 264 pixlar bred och tecknen 4–5 pixlar. Är engelskan högst
  14 tecken: håll översättningen högst 16 tecken om det går, aldrig över 20. Längre texter: högst 30 % längre än
  engelskan. Förkorta hellre än att skriva ut allt.
- **Behåll engelska namn**: Combhollow Hive, personnamn (Edwin, Otto …), «Room 6» översätts som rumsnummer på ditt språk.
  Titlarna på varelserna («The Echo», «The Starer») och sakerna översätts.
- **Tecken**: bara vanliga bokstäver i ditt språk, siffror och vanlig interpunktion. Inga emojier. Citattecken:
  « » eller „ “ eller “ ” är ok. Kör `node tools/i18n-ut.mjs` – den visar saknade nycklar, fel platshållare och tecken
  som pixeltypsnittet saknar. Rätta tills din rad säger `saknas 0 … fel 0`.
- **Butiken** (`store`): `name` lämnas «Combhollow Hive Motel: Night Desk». `subtitle` högst 30 tecken, `promo` högst 170,
  `description` högst 4000, `keywords` högst 100 tecken (kommaseparerat utan mellanslag efter komma, sökord som folk i
  ditt land faktiskt skriver), `whatsNew` med samma rader. Spelets språk heter i whatsNew vid sina namn på ditt språk.
- **Köp** (`iap`): namn högst 30 tecken, beskrivning högst 45. **Game Center** (`gc`): titel högst 30 tecken; topplistornas
  två ändelser börjar med mellanslag (« nights», « night»). **Push** (`push`): behåll `{0}`/`{1}`.
- Rör inga andra filer.
