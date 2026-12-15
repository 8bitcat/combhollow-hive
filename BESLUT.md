# Beslut (Carl frågas inte – rekommenderat val, en rad per beslut)

## 15 dec
- 2026-12-15 Namnet «Combhollow Hive» var ledigt och är reserverat i App Store Connect: bundle-id io.eightbitcat.combhollowhive, Apple ID 6847474246, App ID 5MGMU9SWJY. Codemagic-delen av ny-app.mjs kördes inte (vi bygger hemma). DSA satt (traderAppOverride = false). Apple-sessionen förnyades tyst (INLOGGAD).
- 2026-12-15 Pixelgrafiken ritas i kod med ARK-kitet (Drömgården-stilen), inte med bildmodeller på grafikkortet: pixelstil.md förbjuder bildmodeller, så «grafik via GPU-kön» gäller bara ljudet.
- 2026-12-15 Ljud: musik och effekter görs av ACE-Step/Stable Audio via GPU-kön (ai-ljud/ch_kedja.sh, rad «Combhollow-ljud» i KO.md). Kön är lång, så 1.0 skickas in med syntljud som reserv (sound.js) och AI-ljudet släpps som OTA när kedjan är klar. Drottningens röst (Orpheus) blir textbubblor i 1.0.
- 2026-12-15 Priser: 12 kr → $0.99, 25 kr → $1.99, 59 kr → $4.99, 119 kr → $9.99, 249 kr → $19.99 (närmaste Apple-nivå; 25 kr ligger närmare 29 kr än 19 kr).
- 2026-12-15 Game Center tas inte med i 1.0 (bonusregel, inget krav); kan läggas till senare.
- 2026-12-15 Balans (tools/balans.mjs): vintermål 450/1100/1900/3200/5200/8000, sedan ×1,4 per år; byggkostnad 18·1,09^(n−4); honungsförråd 200; förstärkning ×1,75/×2,5. En aktiv bot klarar år 1–3 på 3/7/16 min, en lat (in var 3:e min) år 1–2.
- 2026-12-15 Vännerna: kupkoden (sex siffror) + svärmbi en gång per vän och dag (30 pollen + 1 bi hos mottagaren, högst 20 väntande, push «X skickade dig ett svärmbi» 08–21). Rang skickas som tal (år·100 + nivå) och blir text på läsarens språk.
- 2026-12-15 Reservljud i 1.0 (eget AI-ljud står sent i GPU-kön): musik var=Raingutter «vaxthus», sommar=Greenhouse «pussel», höst=Raingutter «meny», vinter=Greenhouse «meny»; effekterna klick/öppna/stäng/fel/blomma/dropp/bygg/lås upp från Greenhouse Grid Logic, gåva/köp/svit/ängens bakgrund från Puttering Pines. Allt är vår egen AI-musik. Övriga ljud är syntljud tills ch_kedja.sh är klar och släpps som OTA.
- 2026-12-15 G6: App Store Server Notifications V2 går till https://combhollow.8bitcat.io/asn (produktion + sandlåda, satt med `asc-app.mjs asn`). Köp och återbetalningar loggas i tabellen `kop` (högst 5000 rader). Signaturkedjan verifieras inte än, så raden ger aldrig något i spelet. Svaret på CONSUMPTION_REQUEST kommer i en senare version.
- 2026-12-15 G4: A/B-variant per installation (`S.ab`, skickas som `ab_a`/`ab_b`). Variant b erbjuder nektardroppen redan vid 60 % av vintermålet, variant a vid 75 %. Allt annat styrs via självuppdateringen (OTA).
- 2026-12-15 G1: köpet skickas som `kop` (standard) och `kop:<produkt>:d<speldag>` från butiken (priset följer produkten).
- 2026-12-15 Skärmbilder: alla 15 språk × iPhone 6,9", 6,5" och iPad 13" (bygget har UIDeviceFamily 1,2), sex bilder ur riktigt spel år 2 (kupan, ängen, bygga, vintermålet, vänner, butiken).
- 2026-12-15 Startskärmens bakgrund #3a2414 (mallen hade Hollowmeres mörka färg).
- 2026-12-15 Game Center-rättigheten borttagen ur App.entitlements (profilen saknar den och 1.0 har inget Game Center; bygge 1 stoppade i paketera.sh).
- 2026-12-15 Inskick utan att vänta (Appvakten 09:05, «stanna inte»): skärmbilder uppladdade för en-US, sv, de-DE och fr-FR. Övriga 11 språk visar de engelska bilderna i App Store tills 1.0.1, där de laddas upp med `node app/tools/asc-app.mjs bilder` (bilderna finns redan i app/store/skarmbilder/).
- 2026-12-15 Inskickad 1.0 bygge 1 med alla 5 köp i samma reviewSubmission cd978954-c6d0-48d3-9f31-2d98f0865ce2, AFTER_APPROVAL. AI-ljudet (gpu-kön, ch_kedja.sh) släpps som självuppdatering när det är klart.
- 2026-12-15 Självuppdatering 1.0.1: guiden enligt grundregel 1c (resten av skärmen nedtonad, tryck utanför målet sväljs, målet pulserar, «Tryck på …»). Rättar också ett fel: steg 6 (vintermålet) avslutade aldrig guiden, så notisfrågan och `intro_klar` kom aldrig. Provat med riktiga tryck på en, de och fi (tools/dbg/guide.mjs).
