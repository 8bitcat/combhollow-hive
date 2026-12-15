# Combhollow Hive – handover (2026-12-15, session combhollow-hive-35)

## Status
- **App Store:** 1.0 build 1 submitted to App Review together with all 5 purchases, AFTER_APPROVAL.
  - reviewSubmission `cd978954-c6d0-48d3-9f31-2d98f0865ce2`, status WAITING_FOR_REVIEW.
  - App id 6847474246, bundle `io.eightbitcat.combhollowhive`.
- **TestFlight:** build 1 is VALID and IN_BETA_TESTING. Carl was still INVITED and the invite was resent; he needs to tap
  View in TestFlight in the email. Check with `node app/tools/asc-testflight.mjs --bundle io.eightbitcat.combhollowhive`.
- **Self-update (OTA):** 1.0.1 is live, tag v1.0.1 and version.json on Pages.
  - The guide follows base rule 1c and step 6 now finishes. Test: `node tools/dbg/guide.mjs [en|de|fi]`.
- **Server:** https://combhollow.8bitcat.io.
  - Friends, swarm bees, push, «come back» notifications.
  - `/asn` logs App Store Server Notifications V2. Test: `node server/test.mjs`.
- **Concept JSON:** fas = «inskickad».
- **Repo:** https://github.com/8bitcat/combhollow-hive (master). Push only with `bash tools/push.sh`.

## Remaining (1.0.1 / next version)
1. **AI audio (gpu:44 in `_lock/KO.md`) runs standalone** and survives the window closing.
   - Started 2026-12-15 09:21 as **node PID 114512**:
     `node jobb.mjs kor gpu:44 --utan-heavy --vakta ai-ljud/ut-ch --vakta ai-ljud/ut-ch-kedja.log -- bash ai-ljud/ch_fristaende.sh`.
   - The script runs ch_kedja.sh (4 songs × 2 + 24 sounds × 3), then `ch_valj.py auto` + `kontroll`, which write to `audio/`.
   - Logs: `ai-ljud/ut-ch-jobb.log`, `ut-ch-kedja.log`, `ut-ch-valj.log`. The job system marks the job done and removes the KO row.
   - When the tower wakes the session:
     - check `ut-ch-valj.log` (no silent files)
     - run `node tools/shot.mjs` and a quick listen
     - `node tools/slapp.mjs 1.0.2 "Eget ljud"`
     - send «din tur» to the next session in KO.md if the job system hasn't already
   - Until then 1.0 uses reserve audio from our own AI music (BESLUT.md).
2. **Screenshots for 11 more languages** (only en-US, sv, de-DE and fr-FR are uploaded).
   - The images are already in `app/store/skarmbilder/<sprak>/`.
   - After approval: `node app/tools/asc-ny-version.mjs` (1.0.1), then `node app/tools/asc-app.mjs bilder`.
3. **After approval, per the base rules:**
   - E1–E6 expansion in the next version
   - bonus items 11–15: In-App Event, Game Center (needs the capability on the App ID + a new profile, see APPLE-FEL ITMS-90163), PPO, season pass, «we miss you»
   - G6 continuation: verify the ASN signature chain and answer CONSUMPTION_REQUEST
   - optional: a nicer winter scene (the trees look like lollipops)

## Good to know
- Home build: `bash tools/bygg-kedja.sh <version>` via `jobb.mjs kor bygg:<nr>`. inskickskoll runs automatically.
  - App.entitlements must not contain game-center while the profile lacks it.
- Store screenshots: `node tools/storebilder.mjs [alla|sv,de…] [iphone69|iphone65|ipad]`. Purchase review image: `… iap`.
- The i18n maps are keyed on the English text. Changing the English in `L([...])` loses the translations
  (`node tools/i18n-ut.mjs` shows what is missing).
- Decisions in BESLUT.md, and the release memory in project_release_2026-12-15-combhollow-1-0.
