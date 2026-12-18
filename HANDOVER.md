# Combhollow Hive – handover (2026-12-18 16:35, session kingensdator-sparkling-thunder)

## Nya bin i kupan (förslag, väntar på Carls besked)
- **Artefakt:** https://claude.ai/artifact/7Lvm5SJvPqc47yPXmkKEZS (version 2, «Mindre bin, getingar»). **Källa:** `docs/forslag/nya-bin/nya-bin.html`.
  Den innehåller en levande kupa med de nya figurerna ritade i ARK.Pix och spelets palett. Figurerna kan kopieras rakt in i `js/art.js`.
- **Carls önskemål (18 dec):**
  - större drottning, fler detaljer och olika bin: ammor, byggare, samlare med pollen, vaktbin/soldater och en drönare
  - personligheter, och mer interaktivt
  - **«lite mindre»** än första förslaget
  - **getingar i stället för rövarbin:** det ska synas att de slåss, en geting är mycket starkare än ett bi och tar **3–5 bin**
- **Version 2 har:**
  - **Storlekar:** arbetsbi 14×9, drottning 22×14 (mantel och krona), geting 22×13 (bildpunkter utan kontur).
  - **Striden:**
    - Bibollen bildas runt getingen när den har kommit en bit in. Under striden syns dammoln, smällar och en livsmätare.
    - Döda bin faller på rygg till botten. Nya soldatbin kommer ut ur kakan.
    - Getingens styrka: hp 22, 1 hp/s per bi och ett dödat bi per 0,65–1,0 s. Minst 3 och högst 5 dödade bin per geting. Ett tryck = −3 hp.
    - Provkört: 4,0–4,3 bin per geting.
  - **Personligheter:** namn och 7 humör, med repliker per yrke.
- **Nästa steg när Carl säger vilka steg:** bygg planen i artefakten i den här ordningen:
  1. Nya figurer.
  2. Yrkena syns i kupan.
  3. Tryck på bi, med namn och humör på 13 språk.
  4. Getingar anfaller: högst 1 gång om dagen, aldrig under guiden, bina dras från `S.bees`.
  5. Drottningens påbud.
  6. Bina byter yrke med åldern.
- **Släpp:** självuppdatering. Den går ut tillsammans med **1.0.9 när 1.1 är godkänd**, eftersom köpkoden redan ligger i master. Bygg på master.

## Current state
- **App Store:** **1.1 build 2 is out** (READY_FOR_SALE 18 Dec, reviewSubmission `217f8eaa` COMPLETE), and all 4 new
  purchases (bloom, rosewax, heatherwax, moonwax) are APPROVED. Game Center (2 leaderboards) is on the version.
  - New store name «Bee Colony: Hive City Builder», subtitle translated per language, screenshots in all 15 languages.
  - App id 6847474246, bundle `io.eightbitcat.combhollowhive`.
- **In-App Event** «Lindblomningen 2027» (6849023484) is in review (reviewSubmission 67e79ca3); it publishes 1 Jan 2027, runs 15–22 Jan.
- **TestFlight:** 1.1 build 2 IN_BETA_TESTING, Carl INSTALLED.
- **Self-update:** 1.0.9 «Blomsterregn, vaxfärger och topplistor» is live (18 Dec, sha256 checked on Pages). It gives
  1.0 and 1.1 players the shop items. The crown button only shows in the 1.1 shell (the GameCenter plugin is missing in 1.0).
- **Report:** https://kingensdator.taildec823.ts.net/rapport/combhollow-hive/ – all 30 proposals done (framsteg 30/30).
- **Server:** https://combhollow.8bitcat.io: friends, swarm bees, push, weekly honey (vh/vk), `/asn`.
- **Repo:** https://github.com/8bitcat/combhollow-hive (master). Push only with `bash tools/push.sh origin master`.

## Done
- The game, 15 languages, pixel art in code (Drömgården style), the guide (6 steps, skippable, reopenable from settings).
- The ten base rules and G1–G7.
  - Notifications, server push, progression, purchases in 1.0, rating prompt, «More games», stats8.
  - The starter offer, A/B variant, ASN logging.
- App Store Connect:
  - info, texts in 15 languages, review notes, price (free, not China)
  - App Privacy (4 data types)
  - 5 purchases with 15 languages and a review image
  - ASN URL (V2)
  - screenshots for en-US, sv, de-DE, fr-FR

## Miljöljud
- 1.0.3 «Miljöljud» (CC0 bumblebees) is live. The Sonniss loops `bikupa`/`bikupa_nara` are **in the 1.1 shell**
  (forbered.sh → res/miljo, MiljoPlugin), never in the repo or the zip (.gitignore, build.mjs/paket.mjs filter).
  Check on TestFlight that the hive hum is heard, also after a self-update.

## Waiting (nothing needs to happen in this window)
| What | Waits on | Next step |
|---|---|---|
| In-App Event Lindblomningen | **Apple** | `node app/tools/asc-event.mjs koll`. Rejected: fix the text/images and resubmit. |
| AI audio «Eget ljud» | GPU queue | See BESLUT; release as the next free self-update version (1.0.10 or later). |
| «Nya bin i kupan» | **Carl** (which steps) | Build on master as a self-update; no new App Store build needed. |

**When woken:**
- **Apple changes the Lindblomningen event:** approved means nothing to do. Rejected means fix it and resubmit.
- **Carl picks steps for «Nya bin i kupan»:** build them and release as self-update 1.0.10 or later.
- **Not before Carl's answer:** a new App Store version (1.2) is only needed when the shell changes.

## Open questions / later
- **G6:** the ASN signature chain is not verified yet (the log grants nothing) and there is no CONSUMPTION_REQUEST reply. Planned for a later version.
- **After approval (base rules, without asking):**
  - E1–E6 expansion
  - remaining bonus items: PPO, season pass, «we miss you» (In-App Event and Game Center are done)
- **Optional:** a nicer winter scene (the trees look like lollipops).

## Evidence
- Build: inskickskoll 0 errors and 1 warning (iPad, screenshots uploaded), VALID 07:58. The log was in the session's scratchpad. Build history in ASC/TestFlight.
- Submission: `node app/tools/asc-app.mjs inskick` (217f8eaa COMPLETE, 1.1 + 4 purchases APPROVED, 18 Dec).
- Self-update 1.0.9: npm test passed, the version.json and zip sha256 on Pages match (d3476840…).
- Server: `node server/test.mjs` → SERVERTEST GODKÄNT (including ASN).
- Guide: `node tools/dbg/guide.mjs en|de|fi` → GUIDEPROV GODKÄNT. Screenshots in `shots/guide-*.png`.
- Offline start: `node tools/dbg/offline.mjs` (ready in ~1.2 s, no page errors).
- Translations: `node tools/i18n-ut.mjs` (228 texts, 0 missing, 0 errors in all 13 files).
- Balance: `node tools/balans.mjs [lat]`. Decisions: BESLUT.md. Release memory: project_release_2026-12-15-combhollow-1-0.
