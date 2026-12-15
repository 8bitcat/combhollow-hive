# Översättning av Combhollow Hive (1.0) – instruktion till översättaren

Spelet: ett mysigt stadsbyggarspel i pixelgrafik. En bikoloni bor i ett ihåligt äppelträd. Spelaren bygger vaxceller
(hexagoner) i kakan: honungsförråd, pollenlager, barnkammare, vaxverkstad m.fl., skickar arbetsbin till blommor på
ängen och samlar honung inför vintern. Varje år har vår, sommar och höst och sedan ett vintermål. Drottningen pratar
i korta, varma repliker. Tonen är vänlig, lite gammaldags och mysig. Spelaren tilltalas med «du» (informellt
du-tilltal där språket har det, t.ex. du/tu/tú/du/sen/kamu/ty).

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
   - **Alla** nycklar i kallor.json ska finnas. Nyckeln ändras aldrig, inte ens ett mellanslag.
   - Använd JSON-strängar (dubbla citattecken, `\"` och `\n` escapade).
2. `tools/i18n/butik-<id>.json` med samma form som `tools/i18n/butik.json` (butikstexter `store`, köp `iap`,
   `gc` = {} tomt, push `push`).

## Regler

- **Platshållare** `{0}`, `{1}` behålls exakt, och lika många `\n` som i engelskan (radbrytningar).
- **VERSALER** i engelskan → versaler i översättningen.
- **Korta texter är knappar och etiketter.** Skärmen är bara 197 pixlar bred och tecknen 4–5 pixlar. Är engelskan
  högst 14 tecken: håll översättningen högst 14 tecken om det går, aldrig över 18. Flikar (Build, Meadow, Shop,
  Friends) och zonflikarna (Glade, Clover, Linden, Heath) högst 8 tecken. Längre texter: högst 25 % längre än
  engelskan. Förkorta hellre än att skriva ut allt.
- **Behåll engelska namn**: Combhollow Hive. Smeknamnen (Busy Bee, Amber Drone …) står inte i kallor.json och rörs inte.
  Blomnamn, cellnamn, ängarnas namn och drottningens förmågor översätts naturligt (maskros = dandelion osv.).
- **Tecken**: bara vanliga bokstäver i ditt språk, siffror och vanlig interpunktion. Inga emojier. Citattecken:
  « » eller „ “ eller “ ” är ok. Kör `node tools/i18n-ut.mjs` – den visar saknade nycklar, fel platshållare och tecken
  som pixeltypsnittet saknar. Rätta tills din rad säger `saknas 0, överflödiga 0, fel 0`.
- **Butiken** (`store`): `name` lämnas «Combhollow Hive». `subtitle` högst 30 tecken, `promo` högst 170,
  `description` högst 4000, `keywords` högst 100 tecken (kommaseparerat utan mellanslag efter komma, sökord som folk i
  ditt land faktiskt skriver om bin, honung, stadsbyggare, mysiga spel), `whatsNew` som engelskan.
  Kör `node tools/i18n-butik-koll.mjs` – din fil ska säga `ok`.
- **Köp** (`iap`): namn högst 30 tecken, beskrivning högst 45. **Push** (`push`): behåll `{0}`.
- Rör inga andra filer.
