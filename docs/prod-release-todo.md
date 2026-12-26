# Production release to-do: Google Play, without ads

The checklist for shipping version 1.0.0 to Google Play **with ads switched off**. Work top to bottom: section 1 must be done before the production build, and the audit gate (section 4) must be green before anything goes to the production track.

Written 2026-12-18 from the repo, the audit runs below, [play-store-release.md](play-store-release.md) and [launch-todo.md](launch-todo.md). Those two docs hold the step-by-step details; their ads answers were updated for the no-ads release on 2026-12-18. Where anything still disagrees, **this list wins**.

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
- [x] **Ads SDK, sample AdMob app ID and Advertising ID** (security H1). Decision: **keep the ads package, ads off**. The Mobile Ads package and plugin stay (the SDK needs an app ID or it crashes at launch), but the app never starts it, and a build without ads now blocks `AD_ID` and turns off Firebase Analytics' Advertising ID collection (section 2).
- [x] **Two Firestore rules holes** (security M1, M2): reports and screenshots now belong only to the account that sent them (a crafted `#pid=` link no longer exposes a victim's report), and the rate-limit stamp can't be deleted inside its minute. Rules tests W27 and W28 added; 216 rules tests pass.
- [x] **Owner: deploy the rules and the website together, again.** First done 2026-12-18 from `release/no-ads-launch-fixes` at `6ca88eb`. The PR review fixes add the `deletedAccounts` rule, which both the app's and the delete page's account deletion now write, plus privacy page changes; the delete page's new script needs the new rule, so they go in one deploy. Done 2026-12-19 from `66866e1`; the live pages and delete script match the branch. Until the branch is merged, don't deploy from `main`: it would put the old rules and pages back.

  ```bash
  npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af
  ```

- [x] **Backup and device transfer** (security L1): `allowBackup: false` keeps the refresh token, save and purchase tokens out of Drive backups, and `plugins/with-no-device-transfer.js` adds `android:dataExtractionRules`, because from Android 12 `allowBackup` alone doesn't stop a device-to-device transfer to a new phone. Guests start fresh on a new phone unless signed in; the privacy page says so.
- [x] **PR #2 review fixes**: the Privacy Sandbox ad permissions (`ACCESS_ADSERVICES_AD_ID`, `_ATTRIBUTION`, `_TOPICS`) are blocked without ads; in-app DELETE ACCOUNT finds screenshots by their report's ID instead of downloading them; and account deletion writes `deletedAccounts/{uid}`, so reports that only name the player are removed by hand within 30 days ([web-pages.md](web-pages.md)).
- [x] **Offline cloud-save writes** (memory M1): at most one write is in flight; changes meanwhile are sent once, as the latest content, when it settles.
- [x] **Mixpanel's offline queue** (memory M2): the app now stops adding events to Mixpanel while 500 are unsent (warning A4), so a token is safe to ship. Setting `EXPO_PUBLIC_MIXPANEL_TOKEN` is still your choice (section 3).

## 2. Make "no ads" true everywhere

Ads stay off at run time: with `EXPO_PUBLIC_ADS_ENABLED` unset, the app never starts the Mobile Ads SDK, shows no consent form, makes no ad requests, and hides x2 COINS, FREE HEART, FREE COINS and every No Ads offer. The package and its plugin stay installed for the later release with ads.

- [x] **Advertising ID**: a build without ads blocks `com.google.android.gms.permission.AD_ID` and the three Privacy Sandbox `ACCESS_ADSERVICES_*` permissions (`app.config.ts`; the Mobile Ads SDK and Firebase Analytics merge them in), and `firebase.json` sets `google_analytics_adid_collection_enabled: false`. Answer **No** in Play's Advertising ID form. The switch is part of the native fingerprint, so an over-the-air update made with ads on can't reach a no-ads build.
- [x] **Unused permissions**: `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` are blocked, next to `SYSTEM_ALERT_WINDOW`.
- [x] **Website**: `web/privacy.html` and `web/terms.html` say this version shows no ads and doesn't use the advertising ID, drop No Ads and AdMob, and describe the backup change. Live since 2026-12-18.
- [x] **Store description** in [play-store-release.md](play-store-release.md) now reads "free to play, with no ads"; that doc's Play Console answers (Ads: No, Advertising ID: No, four coin packs only) are updated too.
- [ ] **Owner: keep `EXPO_PUBLIC_ADS_ENABLED` unset** in every EAS environment. Before each build, `npx expo config --json` must show `com.google.android.gms.permission.AD_ID` and the `android.permission.ACCESS_ADSERVICES_*` permissions under `android.blockedPermissions`.
- [ ] **Owner: check the economy without rewarded ads.** FREE HEART, x2 COINS and FREE COINS are gone, so play and coin packs are the only sources of hearts and coins. Play 20+ levels and confirm hearts refill fast enough; tune with Remote Config ([launch-todo.md §4](launch-todo.md)) rather than a new build if needed.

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
- [ ] **Owner: EAS `production` environment variables.** List them and check against `.env.example`:

  ```bash
  npx eas-cli@latest env:list --environment production
  ```

  - Must be set: the six `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, and `GOOGLE_SERVICES_JSON` (file variable).
  - Optional: `EXPO_PUBLIC_MIXPANEL_TOKEN` (and `EXPO_PUBLIC_MIXPANEL_REGION` if not US). Without it Mixpanel stays off.
  - Must **not** be set (or set to anything but `true`): `EXPO_PUBLIC_ADS_ENABLED`. Leave every `EXPO_PUBLIC_ADMOB_*` empty.

- [ ] **Owner: both SHA-1 fingerprints in Firebase** (Play Console, Test and release, App integrity: upload key and app signing key) → Firebase Android app → download the new `google-services.json` → update `GOOGLE_SERVICES_JSON` in EAS. Without this, Google sign-in fails in the Play-installed app.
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
- [ ] Dev: L2 when ads are turned on, together with the banner heap-dump check.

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

- [ ] **Dev:** production build from a clean, pushed `main`, after merging `release/no-ads-launch-fixes`:

  ```bash
  npx eas-cli@latest build --platform android --profile production
  ```

- [ ] **Dev: inspect the bundle before uploading.** Download the `.aab` and dump its manifest with [bundletool](https://developer.android.com/tools/bundletool) (`bundletool dump manifest --bundle app.aab`). Check: package `com.water.sort.game.puzzle`, the new version code, `targetSdkVersion` 36, no `android:debuggable`, no `SYSTEM_ALERT_WINDOW`, no `AD_ID`, `ACCESS_ADSERVICES_*`, `READ_EXTERNAL_STORAGE` or `WRITE_EXTERNAL_STORAGE` permission, `android:allowBackup="false"` and `android:dataExtractionRules="@xml/data_extraction_rules"`. The AdMob `APPLICATION_ID` meta-data is Google's sample ID; that is expected, since the SDK is kept but never started.
- [ ] **Owner:** upload to **Internal testing**, add release notes and testers, roll out.
- [ ] **QA: test on a real phone installed from the internal testing link:**
  - no ad, ad placeholder, "watch ad" button, consent form or No Ads offer anywhere (Home, Shop, COMPLETED!, OUT OF HEARTS, Settings);
  - play 30+ levels in one session, with sound and music on; background and resume mid-level; rotate is locked to portrait;
  - buy each of the four coin packs with license-test cards, cancel one, use the slow and declined test cards, reinstall and RESTORE PURCHASES;
  - sign in with Google, sign out, sign in on a second phone (cloud save arrives), delete the account in the app and check the Firestore document is gone;
  - airplane mode: the game plays offline and syncs when back online;
  - Feedback, Report a bug, Privacy, Terms and Delete my data links open the right pages;
  - the RATE WATER SORT pop-up appears once, after the seventh won level.
- [ ] **Owner:** read the **pre-launch report** (Play Console, Testing) and fix every crash, ANR, security or accessibility warning.
- [ ] **Owner:** check Crashlytics shows the test sessions and no crashes, and Firebase Analytics (DebugView or the next day's report) shows `level_start` / `level_complete`.

## 7. Play Console: answers for a no-ads release

- [ ] **App content, Ads:** "No, my app does not contain ads".
- [ ] **Advertising ID:** "No" (section 2).
- [ ] **Data safety:** [launch-todo.md §8](launch-todo.md) without any Google Mobile Ads entries (skip §5 step 11). Account deletion URL `https://water-sort-517af.web.app/delete-account`.
- [ ] **Content rating (IARC):** no violence, gambling or user-generated content; digital purchases yes; **ads no**.
- [ ] **Target audience:** 13 and older (keeps the app out of the Families programme).
- [ ] **App access:** everything works without signing in.
- [ ] **In-app products:** create and activate only `coins_500`, `coins_1200`, `coins_2500`, `coins_6500`. **Do not create or activate `no_ads`.**
- [ ] **License testing:** testers' Google accounts added.
- [x] **Main store listing:** name, short and full description, icon `store/play/app-icon-512.png`, feature graphic `store/play/feature-graphic-1024x500.png`, screenshots in `store/play/screenshots/`. Saved on 2026-12-24 (texts in [play-store-release.md](play-store-release.md)); no screenshot shows an ad or a No Ads offer. The description no longer says "with no ads", since ads are being built for a later release. AI asset declaration: all nine assets are labelled as created or edited with AI (the icon, feature graphic and screenshot frames are drawn by code Claude wrote).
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
- [ ] When ads are added later: [launch-todo.md §5](launch-todo.md) in full, restore the AdMob plugin and autolinking, set `EXPO_PUBLIC_ADS_ENABLED=true`, update the privacy page, terms, store description, Ads declaration and Data safety, and ship a new native build.
