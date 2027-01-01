# Production release to-do: Google Play, with ads

The checklist for shipping version 1.0.0 to Google Play **with ads switched on** (Unity LevelPlay, decided 2026-12-24; until then this list planned a release without ads). Work top to bottom: sections 1 and 2 must be done before the production build, and the audit gate (section 4) must be green before anything goes to the production track.

Written 2026-12-18 from the repo, the audit runs below, [play-store-release.md](play-store-release.md) and [launch-todo.md](launch-todo.md). Those two docs hold the step-by-step details; their ads answers were updated for the release with ads on 2026-12-24. Where anything still disagrees, **this list wins**.

Each item names who does it: **Dev** (code, builds, website), **Owner** (Play Console, Firebase, Expo or Google accounts), **QA** (testing on a phone).

**Audit summary (2026-12-18).** Found on `main` at `c88f0fa`; fixed on branch `release/no-ads-launch-fixes`:

| Audit    | Found                                                                                                    | After the fixes                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Package  | 0 high or critical; 8 moderate, none reachable in the shipped app                                        | Unchanged, accepted (section 5.1)                                                                    |
| Code     | 4 stale tests on `main`; expo-doctor: missing `expo-asset`, 13 SDK mismatches                            | **Pass**: typecheck, lint, format, 2,017 tests, 216 rules tests, 8 emulator tests, expo-doctor 20/20 |
| Security | No critical; 1 blocker (ads SDK, sample AdMob ID, Advertising ID); 2 Medium Firestore rules holes; 5 Low | **Blocker and Mediums fixed**; 4 of 5 Low fixed; rules and website deployed 2026-12-19               |
| Memory   | Nothing grows per level online; 2 Medium items grow while offline; 2 Low                                 | **Both Mediums and one Low fixed**; runtime check on a phone still to do (section 5.4)               |

---

## 1. Release blockers: fix before the production build

Found by the audits on 2026-12-18 (details in section 5). The code fixes are on branch `release/no-ads-launch-fixes`; what is left needs your accounts.

- [x] **CI on `main` was red**: 4 tests in `__tests__/app-config-test.ts` expected the old EAS project's update URL. Fixed.
- [x] **Missing native peer dependency**: `expo-asset` installed directly (expo-doctor's peer check for `expo-audio`).
- [x] **SDK 58 packages aligned** with `npx expo install --fix` (`expo` 58.1.4, `react-native` 0.88.2, `expo-router` 58.1.1, `react-native-screens` 4.31.0, `@expo/ui` 58.2.0, `react-native-worklets` 0.13.3 and patch bumps; `@react-native/jest-preset` and `@react-native/metro-config` 0.88.2). expo-doctor passes 20/20.
- [x] **Ads SDK, sample AdMob app ID and Advertising ID** (security H1). Decision then: **keep the ads package, ads off**. The Mobile Ads package and plugin stay (the SDK needs an app ID or it crashes at launch), but the app never starts it, and a build without ads blocks `AD_ID` and turns off Firebase Analytics' Advertising ID collection. **Replaced on 2026-12-24 by ads on (section 2)**: the declarations now say the app has ads, and the sample AdMob app ID must be replaced for the consent form.
- [x] **Two Firestore rules holes** (security M1, M2): reports and screenshots now belong only to the account that sent them (a crafted `#pid=` link no longer exposes a victim's report), and the rate-limit stamp can't be deleted inside its minute. Rules tests W27 and W28 added; 216 rules tests pass.
- [x] **Owner: deploy the rules and the website together, again.** First done 2026-12-18 from `release/no-ads-launch-fixes` at `6ca88eb`. The PR review fixes add the `deletedAccounts` rule, which both the app's and the delete page's account deletion now write, plus privacy page changes; the delete page's new script needs the new rule, so they go in one deploy. Done 2026-12-19 from `66866e1`; the live pages and delete script match the branch. Until the branch is merged, don't deploy from `main`: it would put the old rules and pages back.

  ```bash
  npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af
  ```

- [x] **Backup and device transfer** (security L1): `allowBackup: false` keeps the refresh token, save and purchase tokens out of Drive backups, and `plugins/with-no-device-transfer.js` adds `android:dataExtractionRules`, because from Android 12 `allowBackup` alone doesn't stop a device-to-device transfer to a new phone. Guests start fresh on a new phone unless signed in; the privacy page says so.
- [x] **PR #2 review fixes**: the Privacy Sandbox ad permissions (`ACCESS_ADSERVICES_AD_ID`, `_ATTRIBUTION`, `_TOPICS`) are blocked without ads; in-app DELETE ACCOUNT finds screenshots by their report's ID instead of downloading them; and account deletion writes `deletedAccounts/{uid}`, so reports that only name the player are removed by hand within 30 days ([web-pages.md](web-pages.md)).
- [x] **Offline cloud-save writes** (memory M1): at most one write is in flight; changes meanwhile are sent once, as the latest content, when it settles.
- [x] **Mixpanel's offline queue** (memory M2): the app now stops adding events to Mixpanel while 500 are unsent (warning A4), so a token is safe to ship. Setting `EXPO_PUBLIC_MIXPANEL_TOKEN` is still your choice (section 3).

## 2. Ads on: make the build and the declarations match

Version 1.0.0 shows ads through Unity LevelPlay (Unity Ads as the network): a banner under every screen, an interstitial between levels (from level 6, every 2 levels, at least 90 s after any full-screen ad, and never after a level with a rewarded ad), and rewarded ads for x2 COINS, FREE HEART, the Shop's FREE COINS, ADD BOTTLE, and UNDO and HINT when the player is short of coins. No Ads (`no_ads`) removes the banner and interstitials and keeps rewarded ads. Ads need a native build: `EXPO_PUBLIC_ADS_ENABLED` is part of the native fingerprint, so an over-the-air update can't turn them on or off.

- [ ] **Owner: LevelPlay set up** ([launch-todo.md §5](launch-todo.md) steps 1–6): the app, the three ad units, Unity Ads as a network, and your test phone as a test device. Checked 2026-12-26: the app (status Temp), the three ad units, Unity Ads and ironSource Ads networks are there, and the four IDs in EAS `production` match. **Still to do:** no test device is registered, and the dashboard asks for payment preferences and company info.
- [x] **Owner: EAS variables for ads**, in `preview` and `production`: `EXPO_PUBLIC_ADS_ENABLED=true` and the four `EXPO_PUBLIC_LEVELPLAY_*` values (section 3). Done: checked 2026-12-26 with `eas env:list` on the `mukeshbuwade2017` account.
- [ ] **Owner: consent in the EEA, UK and Switzerland** ([launch-todo.md §5](launch-todo.md) step 7). Add the app in AdMob, publish a GDPR message under Privacy & messaging with Unity Ads and ironSource (LevelPlay) among its ad partners (the form asks consent only for the partners listed), and set `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` in EAS to the real AdMob app ID. The consent form is found through the app ID in the manifest, so with Google's sample ID none of your messages can show. If that isn't ready before the closed test, leave the EEA, the UK and Switzerland out of the test's countries. **Blocked (2026-12-26):** AdMob shows "Your account wasn't approved" (account details inaccurate or incomplete) and opens its signup page instead of Privacy & messaging, so no message exists, and `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` is in no EAS environment. Correct the account details and resubmit; until the message is published, **leave the EEA, the UK and Switzerland out of the closed test's countries**.
- [ ] **QA: ads work with the app ID the build has, before testers are invited.** From reading the code, not yet tested: if Google's consent check fails (possible with the sample app ID), a new install gets no ads anywhere, not only in the EEA, and Add bottle is blocked rather than free. On a real phone with a fresh install of an ads build, confirm the banner loads and Add bottle gives a bottle. Needs the LevelPlay setup above.
- [ ] **Advertising ID**: an ads build no longer blocks `com.google.android.gms.permission.AD_ID` or the three Privacy Sandbox `ACCESS_ADSERVICES_*` permissions (`app.config.ts`); the ads SDKs use them. `firebase.json` keeps `google_analytics_adid_collection_enabled: false`, so Firebase Analytics still doesn't use the Advertising ID. Answer **Yes** in Play's Advertising ID form (section 7). Before each build, `npx expo config --json` must show `AD_ID` and the `ACCESS_ADSERVICES_*` permissions **missing** from `android.blockedPermissions`.
- [x] **Unused permissions**: `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` are blocked, next to `SYSTEM_ALERT_WINDOW`.
- [x] **Website text**: `web/privacy.html` describes the ads, Unity LevelPlay and Unity Ads, the Advertising ID, the consent form, No Ads and the opt-outs; `web/terms.html` has an Ads section and No Ads under purchases (2026-12-24).
- [x] **Owner: deploy the website and the rules** before the build with ads reaches testers, so the live privacy policy matches the app and the build can save. Deploy both from `main`: the pages changed on 2026-12-24, and so did the rules (player schema 4, free undos per player, `0a550d3`). The rules live since 2026-12-19 reject schema 4 saves, so a 1.0.0 build can't save to the cloud until they are deployed ([firebase.md](firebase.md), "Deploy order for player schema 4"): Done 2026-12-26 from content identical to `main` at `796976e`. Later that day the website alone was redeployed from `chore/expo-patches`: the privacy page no longer says the game has Google sign-in. **Merge that branch before deploying the website from `main` again**, or the old text comes back.

  ```bash
  npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af
  ```

- [ ] **Owner: app-ads.txt** ([launch-todo.md §5](launch-todo.md) step 12): `web/app-ads.txt` is live at the root of the Play listing's website (2027-01-01) with Google AdMob's line, Unity's full list and ironSource's line and resellers. Left: the Unity dashboard's App-ads URL (Monetization, Settings, Organization) is empty and its crawler reports `badUrlForm`; set it to the website root (an account setting, owner's call), then check it turns green.
- [ ] **Owner: paste the new full description** from [play-store-release.md](play-store-release.md) into the Play listing and save. Its last paragraph now mentions ads and No Ads; that doc's Play Console answers are updated for ads too (2026-12-24).
- [x] **Owner: create `hint_cost_coins` in Remote Config** (1–1000, default 90; table in [launch-todo.md §4](launch-todo.md)). The app uses 90 until it exists. Done 2026-12-26: all 33 Remote Config parameters were published with the in-code defaults.
- [ ] **Owner: Remote Config for the reminders:** create `reminders_on` (1) and `reminder_hour` (19) as in [launch-todo.md §4](launch-todo.md). Without them the app uses the same defaults; `reminders_on` 0 is the kill switch.
- [ ] **Owner: check the economy with rewarded ads.** Play 20+ levels with ads on and with No Ads, and confirm hearts and coins feel fair both ways; tune with Remote Config ([launch-todo.md §4](launch-todo.md)) rather than a new build if needed.

## 3. Accounts, keys and EAS (one time)

- [ ] **Owner: confirm the EAS project.** `app.config.ts` now points at `@mukeshbuwade2017s-team/water-sort` (`0fe26bc4-…`, commit `c88f0fa`), while play-store-release.md still talks about `@mukeshbuwade1/water-sort`. Make sure this project holds the **upload keystore** the first Play upload was signed with, and a version code counter above the uploaded one:

  ```bash
  npx eas-cli@latest credentials -p android
  ```

  ```bash
  npx eas-cli@latest build:version:get -p android
  ```

  If the counter is not above the version code in Play Console (App bundle explorer), set it with `npx eas-cli@latest build:version:set -p android`.

- [ ] **Owner: back up the upload keystore** and its passwords outside the repo (password manager plus one offline copy). Losing it means a Google upload key reset, which takes days.
- [ ] **Owner: EAS `production` environment variables.** List them and check against `.env.example`: Checked 2026-12-26: all the variables below are set in `production` except `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` (section 2). `preview` also has no `GOOGLE_SERVICES_JSON`, so preview builds run without Firebase Analytics, Remote Config and Crashlytics, and no Mixpanel token.

  ```bash
  npx eas-cli@latest env:list --environment production
  ```

  - Must be set: the six `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, and `GOOGLE_SERVICES_JSON` (file variable).
  - Optional: `EXPO_PUBLIC_MIXPANEL_TOKEN` (and `EXPO_PUBLIC_MIXPANEL_REGION` if not US). Without it Mixpanel stays off.
  - Must be set for ads: `EXPO_PUBLIC_ADS_ENABLED=true`, `EXPO_PUBLIC_LEVELPLAY_APP_KEY`, `EXPO_PUBLIC_LEVELPLAY_BANNER_ID`, `EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID`, `EXPO_PUBLIC_LEVELPLAY_REWARDED_ID`, and `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` (the real AdMob app ID, for the consent form; section 2). Give them Plain text or Sensitive visibility, not Secret: `app.config.ts` reads `EXPO_PUBLIC_ADS_ENABLED` and `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`, so they are part of the native fingerprint, and eas-cli never hands Secret variables to the machine running `eas build` or `eas update`. That machine's fingerprint would then differ from EAS's, and the build stops with "Runtime version mismatch" (as with `GOOGLE_SERVICES_JSON`).
  - Must **not** be set in `production`: `EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY` (release builds ignore it, but keep it out).

- [ ] **Owner: both SHA-1 fingerprints in Firebase** (Play Console, Test and release, App integrity: upload key and app signing key) → Firebase Android app → download the new `google-services.json` → update `GOOGLE_SERVICES_JSON` in EAS. Without this, Google sign-in fails in the Play-installed app. 2026-12-26: added the upload key and both Play app signing SHA-1s in Firebase. `GOOGLE_SERVICES_JSON` was not re-downloaded; test sign-in on a Play install before ticking. Not needed for 1.0.0: no screen calls Google sign-in (checked 2026-12-26), though the privacy page still describes it.
- [x] **Owner: Firestore rules and website are live** (`npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af`), including the privacy page that names Crashlytics and Mixpanel. First deployed 2026-12-18 from this branch, and again with the PR review fixes on 2026-12-19 (section 1).
- [ ] **Owner: Play Console payments profile** set up (needed for the coin packs).

## 4. Audit gate: all green before the production build

Rerun on the exact commit you build. Results from 2026-12-18 are in section 5.

- [ ] **Package audit:** `pnpm audit --prod` has no high or critical advisory, and every moderate one is listed as accepted in section 5.1.
- [ ] **Expo health:** `npx expo-doctor` passes 20/20, and `npx expo install --check` reports nothing.
- [ ] **Fingerprint:** before the production build, `node scripts/pull-google-services.mjs` copies the production `google-services.json` into the project folder; without it EAS stops the build with "Runtime version mismatch". Before each `eas update`, `node scripts/check-fingerprint.mjs --build-id <the build on Play>` must report a match. Details: [play-store-release.md, Over-the-air updates](play-store-release.md).
- [ ] **Code:** all four pass:

  ```bash
  pnpm exec tsc --noEmit
  ```

  ```bash
  pnpm lint
  ```

  ```bash
  pnpm format:check
  ```

  ```bash
  pnpm test --ci
  ```

  Also `pnpm test:rules` (Firestore rules, needs the emulator) after any change to `firestore.rules`.

- [x] **Security:** H1, M1, M2, L1 and L3–L5 are fixed on the branch; the rules and website are deployed with the PR review fixes (2026-12-19); L2 and the Info items are tracked.
- [ ] **Memory:** M1, M2 and L1 are fixed on the branch; the runtime check in section 5.4 passes on the release build.
- [ ] **CI:** the GitHub "PR checks" workflow is green on `main`.

## 5. Audit results (2026-12-18, commit `c88f0fa`)

### 5.1 Package audit: pass, 0 high or critical

`pnpm audit`: 8 moderate advisories (1,234 packages). `pnpm audit --prod`: 5 of them. None is reachable by a player:

| Package                         | Comes from                                       | Ships in the app? | Why it is accepted                                                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `css-what` 6.2.2 (3 advisories) | `react-native-svg` → `css-select`                | Yes, but unused   | Only parses CSS inside SVG markup given to `SvgXml`/`SvgCss`/`SvgUri`; the app uses none of them, only static SVG components. The fix (8.1.0) is two majors above what `css-select` 5 asks for, so no override. |
| `minimatch` 10.2.6 (2)          | `expo` → `@expo/fingerprint`                     | No (build tool)   | Runs at build time on the repo's own files. The fix is a major bump; the `minimatch@^11` override in `pnpm-workspace.yaml` already covers v11.                                                                  |
| `glob`, `minimatch` 9 (3)       | `jest` → `babel-plugin-istanbul`, `jest-runtime` | No (dev only)     | Test tooling.                                                                                                                                                                                                   |

- [x] Rechecked after `npx expo install --fix`: still the same 8 moderate (5 in production dependencies), same packages, all accepted as above.
- Not urgent: `pnpm outdated` also lists majors outside the SDK (`@react-native-async-storage/async-storage` 3, `react-native` 0.89). Don't take them before launch; they belong to the next SDK upgrade.

Rerun on 2026-12-26: **fails**. `pnpm audit --prod` has 2 high and 10 moderate advisories (`pnpm audit`: 3 high, 11 moderate).

- [ ] **High: `domutils` 3.2.2 (2 advisories, 4 more moderate)**, from `react-native-svg` → `css-select` 5. It ships in the app but only runs for CSS selection over parsed SVG markup (`SvgXml`/`SvgCss`/`SvgUri`), which neither the app nor the game kit uses, so no player input reaches it. The fix (4.1.0) is a major above what `css-select` 5 asks for. Before the production build, decide: accept it here as unreachable (the gate in section 4 says no high), or override `domutils` and test the SVG screens.
- The other new moderate one is `glob` under `@sentry/react-native` → `@sentry/bundler-plugins`, a build tool that doesn't ship. The `css-what` and `minimatch` ones are the accepted ones above.

### 5.2 Code audit

| Check                       | Result                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| TypeScript (`tsc --noEmit`) | Pass                                                                                                                          |
| ESLint (`expo lint`)        | Pass                                                                                                                          |
| Prettier                    | Pass                                                                                                                          |
| Jest                        | **Fail**: 1,983 of 1,987 pass; 4 fail in `__tests__/app-config-test.ts` (stale EAS project ID, section 1)                     |
| expo-doctor                 | **Fail**: 18/20; missing `expo-asset` peer, 13 SDK version mismatches (section 1)                                             |
| Stray logging               | Clean: no `console.log`/`debug`/`info` in `src/` or `web/assets/js`; 19 `console.warn`/`error` calls, all deliberate warnings |
| Suppressions                | 7 `eslint-disable`, 0 `@ts-ignore`/`@ts-expect-error`/`as any`                                                                |
| TODO / FIXME                | None in `src/`, `modules/` or `app.config.ts`                                                                                 |

- [x] Low: `.firebase/hosting.*.cache` (Firebase CLI deploy cache) was committed in `c88f0fa`. Now in `.gitignore` and removed from git.

**After the fixes:** typecheck, lint and Prettier pass; 2,017 unit tests, 216 Firestore rules tests and 8 account emulator tests pass; expo-doctor 20/20; `npx expo install --check` clean.

Rerun on 2026-12-26: lint, typecheck, Prettier, 2,213 unit tests, 234 Firestore rules tests and 8 account emulator tests pass. expo-doctor passes 20/20 and `npx expo install --check` is clean after the SDK 58 patch updates (`expo` 58.1.5, `expo-router` 58.1.2, `@expo/ui` 58.2.1, `expo-linking` 58.0.18, `expo-splash-screen` 58.0.16, `expo-updates` 58.0.25, `jest-expo` 58.0.18). Rerun on the exact commit you build.

### 5.3 Security audit: no Critical; blocker and Mediums fixed

Read-only review of `firestore.rules`, `firebase.json`, `web/`, `app.config.ts`, the generated Android manifest, `src/` (deep links, URL opening, Remote Config, cloud save, purchases, logging, accounts) and the Kotlin sign-in module, plus a secrets scan of all 73 commits on every branch. **No secret was ever committed** (no keys, keystores, service accounts, `google-services.json` or `.env.local`). The repo is public, so keep it that way.

| Id  | Severity | Finding                                                                                                                                                                                                                                                                                      | Status                                                                                                                                                          |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1  | High     | No-ads build still ships the Mobile Ads SDK, Google's sample AdMob app ID and `AD_ID`, while the privacy page says the game shows AdMob ads (`app.config.ts:26,38-41,106-110`). Declarations would not match the bundle.                                                                     | **Fixed**: package kept, ads off; `AD_ID` blocked, Advertising ID collection off, website updated                                                               |
| M1  | Medium   | Website forms' 60 s rate limit bypassed by deleting `rateLimits/{uid}` (`firestore.rules:269`): unlimited reports with screenshots, so Firestore storage, writes and cost can be run up.                                                                                                     | **Fixed**, rules deployed 2026-12-18                                                                                                                            |
| M2  | Medium   | Unverified `playerId` from a crafted `#pid=` link lets an attacker list a victim's report and screenshot (`firestore.rules:243-245`, `web/assets/js/reports.js:35`).                                                                                                                         | **Fixed**, rules deployed 2026-12-18                                                                                                                            |
| L1  | Low      | `android:allowBackup="true"`: refresh token, save and purchase tokens go to Drive backup and device transfer.                                                                                                                                                                                | **Fixed**: `allowBackup: false`, plus data extraction rules that also exclude device transfer                                                                   |
| L2  | Low      | Economy is client-controlled: the rules let a player write any coin count to their own save, and granted purchase tokens are tracked only on the device, so an unconsumed purchase seen after a reinstall could grant twice (PLAUSIBLE). Impact: free coins only; the leaderboard is hidden. | After launch: server purchase checks ([launch-todo.md §7](launch-todo.md))                                                                                      |
| L3  | Low      | Guest deletion requests aren't verified: the manual procedure in `docs/web-pages.md:144-149` deletes the save and the Auth user for any submitted ID.                                                                                                                                        | **Fixed**: `docs/web-pages.md` procedure checks the account is anonymous, confirms by email                                                                     |
| L4  | Low      | In-app DELETE ACCOUNT (`src/account/account-actions.ts:160-190`) deletes `users/{uid}` and the Auth user, but leaves that player's website reports, screenshots and `rateLimits` doc (the web flow deletes them).                                                                            | **Fixed**: in-app delete removes them too, and both deletes record the account so reports that only name it are removed by hand (`src/account/website-data.ts`) |
| L5  | Low      | Unused `READ/WRITE_EXTERNAL_STORAGE` in the release manifest.                                                                                                                                                                                                                                | **Fixed**: blocked in `app.config.ts`                                                                                                                           |
| I   | Info     | Google sign-in module sets no nonce (Firebase still checks audience and expiry). CSP in `firebase.json:14` still allows the emulator origins `http://127.0.0.1:8080`/`:9099` in production. EAS Update has no code signing.                                                                  | Open, no impact today (the emulator origins are needed for local website testing)                                                                               |

- [ ] **Owner: turn on 2-step verification** on the Expo account (it can push over-the-air updates to every player), the Google account behind Play Console and Firebase, and GitHub.
- [ ] Owner: set a Firebase/Google Cloud **budget alert** (and know which plan the project is on), so abuse of the website forms shows up as an email, not a bill or a used-up free quota.

Checked and clean: `users/{uid}` rules (owner-only, no list, exact typed and bounded fields, matching what `src/cloud-save/cloud-document.ts` writes); no browser read of others' saves, `deletionRequests` or `rateLimits`; `web/` uses `textContent` only (no `innerHTML`, `eval` or redirects) and re-encodes screenshots (drops EXIF); strict CSP, `nosniff`, Referrer-Policy and Permissions-Policy; deep link `play/[level]` validated (1–9999, unlock and hearts checks); only fixed URLs are opened; Remote Config values bounded with safe defaults; cloud data validated field by field; purchases record the token before granting, reject pending, unknown and other-package purchases, and never log or sync tokens; analytics and warnings carry no PII; release build has R8 on, is not debuggable, has no cleartext traffic and no dev launcher, and exports only `MainActivity`; Play account-deletion requirement met (in app, on the web for Google users, request form for guests); CI runs with read-only contents and no secrets.

### 5.4 Memory leak audit: pass online; offline Mediums fixed

Static review of every timer, listener, store subscription, controller, audio player, animation and cache in `src/`. **No High-severity leak, and nothing grows per level while online.** The level loop changes the game screen's level in place (`router.setParams`), so the stack never grows; every `setTimeout`/`setInterval` has a cleanup; every store `subscribe` returns a working unsubscribe on a `Set`; the 8 effect players and 1 music player are created once per session; the solver keeps no cache between levels; the in-app purchase listeners are removed on close and the granted-token set is capped; every controller's `start()` runs once.

| Id  | Severity | What grows                                                                                                                                                                                                                                                                                                                              | Status                                                                                                                                          |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Medium   | **Cloud-save writes pile up while offline.** `src/cloud-save/cloud-writer.ts:125-133` sends a full-document write for every changed save without waiting for the previous one; offline, Firestore keeps each one queued in memory (about 1–3 per level, each with the whole `bestStars` map). Reconnecting sends them all back to back. | **Fixed**: one write in flight; the latest content goes once when it settles.                                                                   |
| M2  | Medium   | **Mixpanel's queue has no cap** (only when a Mixpanel token is set). JavaScript mode (`src/analytics/mixpanel.ts:172`) keeps unsent events in memory, rewrites the whole queue to AsyncStorage on every event, and reloads the backlog at launch. Offline that is about 4–8 events per level.                                           | **Fixed**: the app skips Mixpanel while 500 events are unsent (warning A4); 2,000 per session if the queue can't be read.                       |
| L1  | Low      | Not growth, but wasted CPU and battery: Home stays mounted under the game, and `src/hooks/use-lives-status.ts:34` re-renders it every second whenever hearts are below full.                                                                                                                                                            | **Fixed**: ticks only while focused and the app is active.                                                                                      |
| L2  | Low      | `src/ads/full-screen-slot.ts:129` keeps the last ad's callbacks (and the previous level screen's closure) until the next ad. Bounded; doesn't happen with ads off.                                                                                                                                                                      | **Not changed**: clearing it would drop a reward that arrives after the ad closes, which the code honours on purpose. Bounded, and ads are off. |
| —   | n/a      | A new banner view per level could leak WebViews.                                                                                                                                                                                                                                                                                        | **Fixed**: one banner view sits under every screen (`src/components/ads/app-banner.tsx`); a new one mounts only to retry a failed load.         |

- [x] **Dev: M1, M2 and L1 fixed** on the branch, with tests.
- [ ] Dev: L2 when ads are turned on, together with the banner heap-dump check. Ads are on in 1.0.0, so this is due before the production build.

**Runtime check on the release build (QA, about 1 hour):**

1. Install a `preview` APK on a mid-range phone or an API 34 emulator. Play 3 levels, go Home, wait 30 s, then run three times:

   ```bash
   adb shell dumpsys meminfo com.water.sort.game.puzzle
   ```

   Note TOTAL PSS, Java Heap, Native Heap, Graphics, Activities and WebViews.

2. Play 50 levels with a mix of wins, fails, undo, add bottle, retry, the coin shop, Settings, Home → Play, and 5 background/foreground switches. Go Home, force a GC in Android Studio's profiler, wait 60 s, and measure again (also once at level 25).
3. Offline: airplane mode, play 30 levels, measure; reconnect, wait 2 minutes, measure again (checks M1 and M2).
4. Background the app for 10 minutes: `adb shell top -p <pid>` shows about 0% CPU.
5. Optional, in a development build: Hermes heap snapshots in React Native DevTools at levels 5 and 30, compared for retained level screens, sessions or listener sets.

**Pass:** PSS grows 15 MB or less from level 5 to 50 and 3 MB or less from 25 to 50; JS heap after GC grows 3 MB or less; Activities stays at 1; memory comes back to within 5 MB of the pre-offline value after reconnecting. **Fail:** steady growth of 0.2 MB or more per level.

## 6. Build and internal test

- [ ] **Dev: merge the open work into `main`:** [PR #10](https://github.com/mukeshbuwade1/water-sort/pull/10) (the ads changes), then [PR #11](https://github.com/mukeshbuwade1/water-sort/pull/11) (package updates, these notes and the website wording). Both change the native fingerprint, so build after they are in.
- [x] **Sign-in wording**: the privacy, terms and delete account pages no longer say the game itself has Google sign-in (deployed 2026-12-26 from `chore/expo-patches`).
- [ ] **Dev:** production build from a clean, pushed `main`, with the ads variables from section 2 set in EAS:

  ```bash
  npx eas-cli@latest build --platform android --profile production
  ```

- [ ] **Dev: inspect the bundle before uploading.** Download the `.aab` and dump its manifest with [bundletool](https://developer.android.com/tools/bundletool) (`bundletool dump manifest --bundle app.aab`). Check: package `com.water.sort.game.puzzle`, the new version code, `targetSdkVersion` 36, no `android:debuggable`, no `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE` or `WRITE_EXTERNAL_STORAGE` permission, `android:allowBackup="false"` and `android:dataExtractionRules="@xml/data_extraction_rules"`. For ads: the `com.google.android.gms.permission.AD_ID` permission **is** present, and the AdMob `APPLICATION_ID` meta-data is your real AdMob app ID, not Google's sample `ca-app-pub-3940256099942544~3347511713`.
- [ ] **Owner:** upload to **Internal testing**, add release notes and testers, roll out.
- [ ] **QA: test on a real phone installed from the internal testing link:**
  - ads, with the phone registered as a LevelPlay test device (never tap live ads on your own app): the banner appears under every screen and never covers a button; the first interstitial comes after level 6, then at most every 2 levels and never within 90 s of another full-screen ad; x2 COINS, FREE HEART, FREE COINS, ADD BOTTLE, and UNDO and HINT when short of coins each pay only once the ad's reward arrives; music and the level timer pause during an ad;
  - with ads unreachable (airplane mode, an ad blocker or private DNS such as AdGuard): ADD BOTTLE gives no bottle, says why and offers Try again; UNDO and HINT are never free; nothing else breaks;
  - online, when the ad network has no ad: ADD BOTTLE gives a free bottle;
  - consent: on a phone in (or a VPN to) the EEA or UK after `adb shell pm clear com.water.sort.game.puzzle`, the consent form shows before any ad, and Settings shows Privacy options. Answer "Do not consent" once, then change it to consent in Privacy options: ads still load both times (not personalised after the refusal);
  - play 30+ levels in one session, with sound and music on; background and resume mid-level; rotate is locked to portrait;
  - buy each of the four coin packs and No Ads with license-test cards: No Ads shows OWNED, the banner and interstitials stop, rewarded offers stay. Cancel one, use the slow and declined test cards, reinstall and RESTORE PURCHASES (No Ads comes back); (Skip for 1.0.0: no in-app products.)
  - sign in with Google, sign out, sign in on a second phone (cloud save arrives), delete the account in the app and check the Firestore document is gone;
  - airplane mode: the game plays offline and syncs when back online;
  - Feedback, Report a bug, Privacy, Terms and Delete my data links open the right pages;
  - the RATE WATER SORT pop-up appears once, after the fifth won level (or at the next break, if an interstitial showed then).
  - reminders (Android 13 or later, fresh install): GET A REMINDER? appears once, after the level-3 win; REMIND ME opens Android's notification prompt and the next level waits for it; NOT NOW never asks again; Settings shows Reminders, on only once notifications are allowed. To see one without waiting a day, set the phone's clock ahead past 7 pm the next day, or run `adb shell dumpsys alarm | grep water.sort` to check three alarms are set. Tapping a reminder opens the game and clears the others from the shade; a restart of the phone keeps them scheduled.
- [ ] **Owner:** read the **pre-launch report** (Play Console, Testing) and fix every crash, ANR, security or accessibility warning.
- [ ] **Owner:** check Crashlytics shows the test sessions and no crashes, and Firebase Analytics (DebugView or the next day's report) shows `level_start` / `level_complete`.

## 7. Play Console: answers for a release with ads

- [ ] **App content, Ads:** "Yes, my app contains ads". The listing then shows "Contains ads".
- [ ] **Advertising ID:** "Yes", used for Advertising or marketing and Analytics (section 2).
- [ ] **Data safety:** [launch-todo.md §8](launch-todo.md), including the ads entry (Unity LevelPlay and Unity Ads: Advertising ID, app interactions, diagnostics, approximate location; shared, for advertising, analytics and fraud prevention; [launch-todo.md §5](launch-todo.md) step 9). Account deletion URL `https://water-sort-517af.web.app/delete-account`.
- [ ] **Content rating (IARC):** no violence, gambling or user-generated content; digital purchases yes; **ads yes**.
- [ ] **Target audience:** 13 and older (keeps the app out of the Families programme).
- [ ] **App access:** everything works without signing in.
- [ ] **In-app products:** create and activate all five: `coins_500`, `coins_1200`, `coins_2500`, `coins_6500` and `no_ads` (one-time, never consumed). **Not for 1.0.0** (owner decision, 2026-12-26). The Shop then has nothing to sell, so check what it shows, and take coin packs and No Ads out of the store description.
- [ ] **License testing:** testers' Google accounts added.
- [x] **Main store listing:** name, short and full description, icon `store/play/app-icon-512.png`, feature graphic `store/play/feature-graphic-1024x500.png`, screenshots in `store/play/screenshots/`. Saved on 2026-12-24 (texts in [play-store-release.md](play-store-release.md)); no screenshot shows an ad or a No Ads offer. The description doesn't say "with no ads"; version 1.0.0 has ads (section 2), and Play adds the "Contains ads" label from the Ads answer. AI asset declaration: all nine assets are labelled as created or edited with AI (the icon, feature graphic and screenshot frames are drawn by code Claude wrote).
- [x] **Store settings:** category Game › Puzzle; website `https://water-sort-517af.web.app`; contact email (saved 2026-12-24).
- [ ] **Countries and pricing:** free; countries chosen.
- [ ] **Owner: closed test, if the developer account is personal and was created after 13 November 2023:** at least 12 testers opted in for 14 days in a row, then "Apply for production" (review up to 7 days). See [play-store-release.md, Phase 8](play-store-release.md).

## 8. Production launch

- [ ] Rerun the audit gate (section 4) on the commit being promoted.
- [ ] Create the production release from the tested internal build (promote it, don't rebuild) as a **staged rollout**: 10–20% first.
- [ ] Watch for 48 hours: Android vitals (crash rate under 1.09%, ANR rate under 0.47%, Play's bad-behaviour thresholds), Crashlytics, purchase success in Play Console. Then go to 100%.
- [ ] Tag the release in git (`v1.0.0`) with the version code.

## 9. After launch

- [ ] JavaScript-only fixes can ship over the air with EAS Update on the `production` channel; native changes need a new build ([play-store-release.md, "Over-the-air updates"](play-store-release.md)). Test every update on the `preview` channel first.
- [ ] Server purchase verification ([launch-todo.md §7](launch-todo.md)): purchases are checked only on the phone until then.
- [ ] Firebase App Check for the website forms and the app, once abuse shows up ([web-pages.md](web-pages.md)).
- [ ] Rerun the package audit monthly and before each release; take Expo SDK patch releases with `npx expo install --fix`.
- [ ] AdMob in LevelPlay ([launch-todo.md §5](launch-todo.md), after step 12). Done 2027-01-01: ad units, AdMob linked in LevelPlay with its three bidder instances, adapter, privacy page, `app-ads.txt` (Google's line, live). Left: a new native build tested on a phone, and Data safety. Data safety already lists the ads SDK's data types, but on 2027-01-01 each was marked shared only (the listing says "No data collection declared"), and fraud prevention was missing; section 8 of launch-todo.md is the plan.
