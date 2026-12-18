# Combhollow Hive – final handover (2026-12-15 09:25, session combhollow-hive-35)

## Current state
- **App Store:** 1.0 build 1 is submitted together with all 5 purchases, AFTER_APPROVAL (goes out automatically once approved).
  - reviewSubmission `cd978954-c6d0-48d3-9f31-2d98f0865ce2`, status WAITING_FOR_REVIEW.
  - App id 6847474246, bundle `io.eightbitcat.combhollowhive`.
- **TestFlight:** build 1 is VALID and IN_BETA_TESTING. Carl stood as INVITED and the invite was resent.
- **Self-update:** 1.0.3 «Miljöljud» is live (17 dec, verified on Pages: version.json + sha256, bikupa 404). Before that 1.0.2 (16 Dec, «Ljudet spelas nu på iPhone»: audio accepts status 0 from the Capacitor file server, LJUDFIX-16-DEC.md). 1.0.1 = the guide (base rule 1c). Test: `node tools/dbg/ljud-status0.mjs`.
- **Server:** https://combhollow.8bitcat.io: friends, swarm bees, push, «come back» notifications, `/asn` (purchase log).
- **Concept JSON:** fas = «inskickad». **Repo:** https://github.com/8bitcat/combhollow-hive (master). Push only with `bash tools/push.sh`.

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

## Miljöljud (17 dec, Carls ja 16 dec 22:17 på «Slingor att godkänna»)
- **Nu (självuppdatering 1.0.3 «Miljöljud»):** humlorna (CC0, egna inspelningar kortade till sömlösa 90 s-slingor) i
  Äppelgläntan och Klöverfältet på sommaren och på Ljungheden sommar och höst. Kupan har CC0-humlorna som reserv. Eget
  reglage «Miljöljud» i inställningarna, 15 språk. Prov: `node tools/miljo-prov.mjs`, nivåer: `node tools/prov-mix.mjs`.
- **Sonniss-slingorna** `bikupa` (kupan, −12 dB) och `bikupa_nara` (många bin) ligger bara lokalt i `audio/miljo/`
  (.gitignore). Repot är publikt, så de committas aldrig, och `app/build.mjs` filtrerar bort dem ur app/www (spärr i
  `app/paket.mjs`). JS-delen är redan klar och ute: `js/sound.js` frågar `Capacitor.Plugins.Miljo` och faller tillbaka
  på CC0-humlorna. Filerna kommer med i nästa App Store-bygge, se nedan.
- AI-ljudet (gpu:44) släpps som nästa lediga version «Eget ljud» (1.0.3 blev miljöljudet, 1.0.4 vinterrättningen 18 dec).

## Inför nästa bygge
**Sonniss-slingorna i app-skalet (gäller tills Carl säger annat).** Bygg inget nytt bara för det här, utan gör det i nästa
bygge som ändå görs (t.ex. efter godkännandet av 1.0). Samma recept som Hollowmere (d83ef27).
1. **Filerna:** i `ios-linux/forbered.sh`, efter `rsync … "$UT/res/"`: `mkdir -p "$UT/res/miljo" && cp
   /mnt/d/GamesProjects/combhollow-hive/audio/miljo/{bikupa,bikupa_nara}.m4a "$UT/res/miljo/"` (stoppa bygget om de saknas),
   och lägg `  - res/miljo` under `resources:` i `ios-linux/mall/xtool.yml` (hamnar som `<App>.app/miljo/`). De ligger
   inte i public/ (build.mjs filtrerar redan bort dem).
2. **Pluginet:** `ios-linux/mall/MiljoPlugin.swift` är färdigt (jsName `Miljo`, `sokvag()`). Kopiera det till Sources som
   GameCenterPlugin i forbered.sh, lägg `MiljoPlugin.self` i `XtoolPluginer.swift` och `'MiljoPlugin'` i
   packageClassList (python-blocket i forbered.sh + grep-kollen).
3. **Prov:** `node tools/miljo-prov.mjs` (läget «skal» låtsas pluginet). Kolla att `app-paket/*.zip` saknar bikupa
   (`unzip -l`), och på TestFlight att kupans surr hörs även efter en självuppdatering (starta två gånger).

## Waiting (nothing needs to happen in this window)
| What | Waits on | Next step when the tower wakes the session |
|---|---|---|
| 1.0 build 1 + 5 purchases | **Apple** (App Review) | Approved: goes out automatically. Then `node app/tools/asc-ny-version.mjs` (1.0.1 in ASC) and `node app/tools/asc-app.mjs bilder` for the 11 languages without screenshots (the images are already in `app/store/skarmbilder/`). Rejected: read the email/ASC, fix, add a row to `D:\GamesProjects\APPLE-FEL.md`, resubmit. |
| AI audio, job gpu:44 | **The GPU queue** (`_lock/KO.md`) | Runs standalone as **node PID 114512** (`jobb.mjs kor gpu:44 --utan-heavy … -- bash ai-ljud/ch_fristaende.sh`): ch_kedja.sh → `ch_valj.py auto` + `kontroll` → `audio/`. When done: read `ai-ljud/ut-ch-valj.log` (no silent files), run `node tools/shot.mjs`, then `node tools/slapp.mjs <next free version> "Eget ljud"`. Send «din tur» to the next session in KO.md if the job system hasn't. |
| Carl's TestFlight invite | **Carl** (View in TestFlight in the email) | `node app/tools/asc-testflight.mjs --bundle io.eightbitcat.combhollowhive` should show ACCEPTED or INSTALLED. |
| Build queue | – | Nothing queued (job bygg:88 is done). |

## Open questions / later
- **G6:** the ASN signature chain is not verified yet (the log grants nothing) and there is no CONSUMPTION_REQUEST reply. Planned for a later version.
- **After approval (base rules, without asking):**
  - E1–E6 expansion
  - bonus items 11–15: In-App Event, Game Center, PPO, season pass, «we miss you»
  - Game Center needs the capability on the App ID + a new profile (APPLE-FEL ITMS-90163)
- **Optional:** a nicer winter scene (the trees look like lollipops).

## Evidence
- Build: inskickskoll 0 errors and 1 warning (iPad, screenshots uploaded), VALID 07:58. The log was in the session's scratchpad. Build history in ASC/TestFlight.
- Submission: `node app/tools/asc-app.mjs inskick` (WAITING_FOR_REVIEW, 5 purchases READY_FOR_REVIEW).
- Server: `node server/test.mjs` → SERVERTEST GODKÄNT (including ASN).
- Guide: `node tools/dbg/guide.mjs en|de|fi` → GUIDEPROV GODKÄNT. Screenshots in `shots/guide-*.png`.
- Offline start: `node tools/dbg/offline.mjs` (ready in ~1.2 s, no page errors).
- Translations: `node tools/i18n-ut.mjs` (228 texts, 0 missing, 0 errors in all 13 files).
- Balance: `node tools/balans.mjs [lat]`. Decisions: BESLUT.md. Release memory: project_release_2026-12-15-combhollow-1-0.
