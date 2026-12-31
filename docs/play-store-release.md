# Releasing Water Sort: Liquid Color on Google Play

**The first release ships with ads** (Unity LevelPlay, decided 2026-12-24). [prod-release-todo.md](prod-release-todo.md) is the current checklist for it, with the pre-release audit results; where this page still disagrees, that one wins.

Every task between today and a live Play Store listing, in order. **You** marks tasks that need your accounts or a decision. **Claude** marks code, builds, the website and text. Each phase needs the phases before it unless it says otherwise. [docs/launch-todo.md](launch-todo.md) has the details behind many steps, and section numbers like "launch-todo §6" point there.

Status checked on 2026-12-05 (repo, website, EAS and Firebase CLI). Steps in your own consoles (Play, AdMob, Google Cloud) and in your other Expo account can't be seen from here, so tick them yourself. You reported the Google sign-in consent screen done on 2026-12-04. On 2026-12-05 you reported the first build (from another Mac and Expo account), its internal testing upload, and the privacy policy and contact email in Play Console. Play facts were checked against Google's help pages on 2026-12-01 (see Sources).

## Where things stand

| Area                                                                            | Status                                                                                                                                                                                                |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game, sign-in, shop, ads code                                                   | Done and merged; package `com.water.sort.game.puzzle`, version 1.0.0, targets API 36                                                                                                                  |
| Launch fixes (website links, Leaderboard hidden, EAS config, release crash fix) | Done, committed and pushed (`e4150ef`); release build smoke-tested on Android 17                                                                                                                      |
| Logo, app icon, splash, Play icon, feature graphic                              | Done (`store/play/`); feature graphic redrawn in the Rubik house style on 2026-12-24                                                                                                                  |
| Store screenshots                                                               | Done: seven captioned 1080 x 1920 (9:16) phone screenshots in `store/play/screenshots/` (2026-12-24)                                                                                                  |
| Firebase project, Android app, Web app, sign-in providers, Firestore            | Done (`google-services.json` and `.env.local` are local and gitignored)                                                                                                                               |
| Google sign-in consent screen                                                   | Done (you, 2026-12-04): published, so any Google account can sign in                                                                                                                                  |
| Firebase CLI login                                                              | Logged in on your other Mac (you, 2026-12-05); deploy website changes from there                                                                                                                      |
| Website and Firestore rules                                                     | **Live** at https://water-sort-517af.web.app (all pages 200); rules live (cloud save works)                                                                                                           |
| EAS (Expo builds)                                                               | First production build made on another Mac with another Expo account (2026-12-05); its upload key and version counter are there. `@mukeshbuwade1/water-sort` has the Firebase variables but no builds |
| Ads (Unity LevelPlay, AdMob later)                                              | **In the first release** (decided 2026-12-24): LevelPlay with Unity Ads, since AdMob is not approved yet. Needs the LevelPlay setup, the EAS ads variables and consent (launch-todo §5)               |
| Crashlytics and Mixpanel                                                        | In code on branch `ui-refresh-analytics`, not merged; Mixpanel has no token yet                                                                                                                       |
| Over-the-air updates (EAS Update)                                               | Set up (2026-12-07) and on `main`. Only builds made after it can take updates; the first Play build can't (see "Over-the-air updates" below)                                                          |
| Play Console app                                                                | Created; first bundle uploaded to internal testing; privacy policy and contact email added (you, 2026-12-05)                                                                                          |

## Next steps

Do 1 to 4 next. The consent screen, the first build and its internal testing upload are done.

1. **You: check the package name** in Play Console (Test and release, App bundle explorer). It must be `com.water.sort.game.puzzle`, the name Firebase and the code use. Play fixes the name with the first upload, so a different one means creating a new app.
2. **You: copy both SHA-1s into Firebase** (Phase 5), then download the new `google-services.json` and give it to Claude (Phase 6, App integrity). Until then, Google sign-in fails in the app installed from Play.
3. **You: move the upload key into `@mukeshbuwade1/water-sort`** (Phase 5), back it up, and tell Claude the uploaded version code. Every later bundle must be signed with that key, and Claude can only build from this Mac's account.
4. **You: decisions** (Phase 1, about 15 minutes). Your developer account type and creation date, the 13+ audience, the four coin pack prices, the countries, and whether server purchase checks must come before launch. Send Claude the answers.
5. **You: the rest of Phase 6**: the store listing (texts below; images in `store/play/`), category and website, every App content form, countries, testers, all five in-app products (the four coin packs and `no_ads`) and license testers. Then send the release for review.
6. **You, before the next build: LevelPlay and consent** (Phase 3). Create the Unity ID, the LevelPlay app, the three ad units and the Unity Ads network, and send the app key and unit IDs. Add the app in AdMob, publish the GDPR consent message and send its AdMob app ID. **Claude** then adds them to EAS with `EXPO_PUBLIC_ADS_ENABLED=true`.
7. **Claude**, after 2 and 3: the next production build, with the new `google-services.json`, a higher version code and the ads variables from 6. **You** upload it to internal testing.
8. **You**: test on a real phone from the internal testing link (Phase 7). Then do the closed test (Phase 8) or go to production (Phase 9).

## How long it takes

- **Internal testing** (up to 100 testers) can start as soon as the first build is uploaded and reviewed. Google reviews an app's first release even there, from a few hours up to about a week.
- **Production** depends on the developer account. A **personal** account created after 13 November 2023 must first run a **closed test with at least 12 testers, opted in for 14 days in a row**. Its "Apply for production" review then takes up to 7 more days. An organization account, or an older personal account, can go to production after one review of up to 7 days.

## Phase 1: Decisions (You, about 15 minutes)

- [ ] Check your developer account type and creation date (Play Console, Settings, Developer account). This decides whether Phase 8 applies.
- [ ] Confirm the audience is 13 and older, so the app stays out of the Families programme.
- [ ] Set the prices for `coins_500`, `coins_1200`, `coins_2500`, `coins_6500` and `no_ads`.
- [ ] Choose the countries to release in (all, or a list).
- [ ] Decide whether server purchase checks (launch-todo §7) must exist before production. Until then purchases are checked only on the phone, so a modified phone could fake them. Most small games launch first and add the checks soon after. The checks need the Firebase Blaze plan.
- [x] Publisher details for the website and listing: Mukesh Buwade, mukeshbuwade2017@gmail.com, India.
- [x] Leaderboard at launch: hidden, since its players are made up.

## Phase 2: Finish and commit the code (Claude, done)

- [x] Full checks passed (typecheck, lint and 1,454 tests; one timing test only passed on a re-run, because the machine was busy). The launch fixes are committed and pushed (`e4150ef`).
- [x] No "nearby devices" prompt in the release build on Android 17: `ACCESS_LOCAL_NETWORK` is granted automatically because the app targets API 36. Check again when the app moves to API 37.
- [x] Release-build smoke test on the emulator: no crash; Home has only Shop and Home tabs; levels 1 to 10 play; SAVE YOUR PROGRESS after level 5 and RATE WATER SORT after level 8; Settings and Profile links open the website in an in-app tab with the right details; the Shop waits for Play prices (expected until the products exist).
- [x] Seven phone screenshots in `store/play/screenshots/`, redone on 2026-12-24 for the game kit look: board, pour, level complete, timed level, Home, daily reward and Me. Play now wants 9:16, so each is a 1080 x 1920 capture framed under a caption. The raw captures are in `store/play/raw/` (dev build with ads off, emulator at `wm size 1080x1920` and `wm density 480`, status bar in demo mode); `node scripts/render-store-screenshots.mjs` re-frames them, and `assets/brand/store-screenshots.mjs` holds the captions.
- [x] Website links in Settings and Profile (Feedback, Report a bug, Privacy policy, Terms; Delete my data for guests).
- [x] Leaderboard tab hidden; the screen is kept for later.
- [ ] EAS project, `eas.json` profiles (`development`, `preview` APK, `production` App Bundle) and the Firebase variables in EAS (needs Firebase variables re-added on `@mukeshbuwade2017s-team/water-sort`).
- [x] Release crash at launch fixed: a keep rule for WorkManager's Room database through `expo-build-properties`.
- [x] Placeholders on the website replaced with the publisher details.

## Phase 3: Accounts and services (You; can run alongside Phase 2)

- [x] **Firebase CLI login**: done on your other Mac (you, 2026-12-05). Run website deploys such as `app-ads.txt` there, or log in on this Mac too so Claude can deploy (it opens a browser):

  ```bash
  npx -y firebase-tools@14.27.0 login
  ```

- [x] **Google sign-in consent screen**, done by you on 2026-12-04 (Google Cloud console, Google Auth Platform: https://console.cloud.google.com/auth/overview?project=water-sort-517af):
  - Branding: app name "Water Sort: Liquid Color", support and developer email `mukeshbuwade2017@gmail.com`, home page `https://water-sort-517af.web.app`, privacy `…/privacy`, terms `…/terms`. Authorized domains are `water-sort-517af.web.app` and `water-sort-517af.firebaseapp.com`. Leave the logo empty: adding one makes Google require brand verification first, which can take days.
  - Data access: only `openid`, `userinfo.email` and `userinfo.profile` (non-sensitive, so no Google review).
  - Audience: External, then **Publish app** so it says **In production**. While it says "Testing", only listed test users can sign in with Google.
  - Clients: check the Android client (`com.water.sort.game.puzzle`) and the Web client. The Web client needs origin `https://water-sort-517af.web.app` and redirect `https://water-sort-517af.web.app/__/auth/handler`.
- [ ] **Unity LevelPlay**, for the first release (launch-todo §5):
  - add the app in the LevelPlay dashboard as an unpublished Android app;
  - create one banner, one interstitial and one rewarded ad unit;
  - send Claude the app key and the three unit IDs.
- [ ] **Ad payments**: add payment details in the LevelPlay and Unity dashboards, or earnings can't be paid out. Keep chasing AdMob's approval in parallel.
- [ ] **AdMob consent messages** (Privacy & messaging): add the Android app in AdMob, create and publish the European (GDPR) message with Unity Ads and ironSource (LevelPlay) among its ad partners, and decide on the US state regulations message (launch-todo §5 step 7: the app doesn't pass that message's opt-out to LevelPlay yet). Send Claude the app's AdMob app ID for `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`: the build otherwise carries Google's sample ID, and then no form shows and ads load in the EEA and UK without consent. Google requires a certified consent tool for ads there. If this isn't ready before the closed test, leave the EEA, the UK and Switzerland out of its countries. **Blocked (2026-12-26):** the AdMob account wasn't approved (details inaccurate or incomplete), so neither the message nor the app ID exists yet.
- [ ] **Play Console payments profile** (Settings, Payments profile). In-app products need it.
- [ ] **Mixpanel** (launch-todo §3, Mixpanel): create the project (choose its data residency), set data retention to 24 months, and add the token to EAS. Builds without the token simply send nothing to Mixpanel.
- [ ] **Crashlytics** (launch-todo §3, Crashlytics): open Crashlytics once in the Firebase console. It shows data after the first release build is launched.
- [x] Expo account: logged in on this Mac as `mukeshbuwade1`.
- [x] Expo account: logged in on this Mac as `mukeshbuwade2017` (team `@mukeshbuwade2017s-team`).
- [x] Firebase console setup: Android and Web apps, Anonymous and Google sign-in, Firestore in production mode, and the delete page's redirect on the Web OAuth client.

## Phase 4: Website and rules live (Claude, after the Firebase CLI login)

- [x] Website and Firestore rules deployed (2026-12-04). The release build's cloud save no longer reports `permission-denied`. For later changes:

  ```bash
  npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af
  ```

- [x] Every page answers 200 with the publisher details: `/`, `/privacy`, `/terms`, `/delete-account`, `/feedback`, `/report-bug`.
- [ ] **You, on your other Mac**: deploy the privacy page update that names Crashlytics and Mixpanel (branch `ui-refresh-analytics`) before a build with them reaches testers.
- [ ] **You, on your other Mac**: deploy the website with the 2026-12-24 privacy page and terms, which describe the ads and No Ads, before the build with ads reaches testers (`npx -y firebase-tools@14.27.0 deploy --only hosting --project water-sort-517af`).
- [ ] Before the build with ads: add `app-ads.txt` with the lines the ad networks show and deploy it. It must sit at the root of the developer website named in the Play listing. Google hasn't confirmed that a `*.web.app` address counts, so connecting a custom domain to Firebase Hosting is safer (optional, about 1 hour plus DNS time).

## Phase 5: The first Play build (done, from another Mac)

- [x] **You**: first production build, made on another Mac with another Expo account and uploaded to internal testing (2026-12-05). Its upload key and its version counter live in that account, not in `@mukeshbuwade1/water-sort`, which has no builds.
- [ ] **You**: back up the upload key. On the other Mac, run `npx eas-cli@latest credentials -p android`, choose production, and download the credentials (`credentials.json` and the keystore). Keep them somewhere safe outside the repo. Losing the key means asking Google for an upload key reset, which takes days.
- [ ] **You**: decide where later builds run. Every later bundle must be signed with the same upload key and have a higher version code.
  - **Recommended: move the key into `@mukeshbuwade1/water-sort`**, the project this repo and its EAS variables point at, so Claude can build from this Mac. Bring the downloaded keystore to this Mac (outside the repo), run `npx eas-cli@latest credentials -p android`, choose production, then Keystore, Set up a new keystore, answer **No** to generating one, and give it the file, alias and passwords. Tell Claude the uploaded version code (Play Console, App bundle explorer); Claude sets the next one with `npx eas-cli@latest build:version:set -p android`.
  - Or keep building from the other account. That project then needs the same EAS variables (the six `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and the `GOOGLE_SERVICES_JSON` file), and only you can start its builds.
- [ ] **You**: copy both SHA-1 fingerprints into the Firebase Android app (Project settings, Your apps, Android, Add fingerprint). Play Console shows both under Test and release, App integrity, App signing: the upload key certificate and the app signing key certificate. Claude can't read the upload key from here, because it lives in the other account.
- [ ] **Claude**, once LevelPlay exists: put the LevelPlay app key and unit IDs into EAS for `production` and `preview` (commands in launch-todo §5). They go into the next build.

## Phase 6: Play Console setup (You, with texts from Claude)

- [x] **Create app**: "Water Sort: Liquid Color", default language English (United States), Game, Free. Accept the declarations.
- [ ] **Main store listing**:
  - app name, short and full description (drafts below);
  - app icon `store/play/app-icon-512.png` and feature graphic `store/play/feature-graphic-1024x500.png`;
  - the phone screenshots in `store/play/screenshots/`.
- [ ] **Store settings**: category Game, Puzzle; website `https://water-sort-517af.web.app`. The contact email is done (2026-12-05).
- [ ] **App content**, every form:
  - Privacy policy: `https://water-sort-517af.web.app/privacy` (done 2026-12-05).
  - Ads: **Yes, my app contains ads**. Play shows "Contains ads" on the listing.
  - App access: all features work without special access (sign-in is optional).
  - Content rating: the IARC questionnaire. No violence, gambling or user-generated content; it has ads and digital purchases.
  - Target audience and content: 13 and older. Answer the "appeals to children" question honestly; the bright art may prompt Google to ask more.
  - Data safety: the answers in launch-todo §8, including the ads entry. The deletion URL is `https://water-sort-517af.web.app/delete-account`.
  - Advertising ID: **Yes**, for Advertising or marketing and Analytics. An ads build keeps the `AD_ID` permission (`app.config.ts`); Firebase Analytics still doesn't collect the Advertising ID (`firebase.json`), only the ads SDKs use it.
  - Government apps, financial features, health, news: none apply. Complete each form Play shows.
- [ ] **Countries and pricing**: the countries from Phase 1; the app is free.
- [x] **Internal testing release**: the first `.aab` is uploaded by hand (2026-12-05).
- [ ] **Internal testers**: if not done yet, add release notes and testers (an email list), and roll out.
- [ ] **App integrity**: after adding both SHA-1s to Firebase (Phase 5), download the new `google-services.json` and give it to Claude; Claude updates it in EAS. Without this, Google sign-in fails in builds installed from Play.
- [ ] **In-app products** (after the upload): create the four coin packs and `no_ads` with the exact IDs and your prices, and activate them (launch-todo §6).
- [ ] **License testing**: add the testers' Google accounts, so purchases can be tested without real charges.
- [ ] Send the release for review (Publishing overview).

## Phase 7: Internal testing (You and Claude)

- [ ] **Claude**, once the upload key is in this account (Phase 5): make the next production build, with the final `google-services.json`, a higher version code and the ads variables (Next steps, 6). **You** upload it to internal testing. Test with this build rather than the first one: if the other account had no Firebase variables, sign-in and cloud save don't work in the first one.
- [ ] **You**: on a real phone, install from the internal testing link and check:
  - play a few levels, with sound and music on (nobody has listened to the generated audio yet);
  - ads, with your phone added as a LevelPlay test device: the banner, an interstitial from level 6 at most every 2 levels, and each "watch an ad" offer paying only after the ad;
  - buy each coin pack and No Ads with test cards (No Ads stops the banner and interstitials and keeps the rewarded offers), cancel a purchase, then use RESTORE PURCHASES after reinstalling (launch-todo §6, step 6);
  - the Feedback, Report a bug, Privacy and Terms links;
  - the RATE WATER SORT pop-up after the fifth won level.
- [ ] Read the pre-launch report (Play Console, Testing) and fix any crashes or accessibility warnings it finds.

## Phase 8: Closed testing (only for a personal account created after 13 November 2023)

- [ ] Create a closed testing track with the internal build, and invite at least 12 testers (a Google Group or an email list).
- [ ] Keep at least 12 testers opted in for 14 days in a row. Collect their feedback and fix what they find.
- [ ] Dashboard, **Apply for production**: answer the three-part questionnaire about the test. That review takes up to 7 days.

## Phase 9: Production launch

- [ ] Create the production release, ideally a staged rollout (for example 20%, then 100%), and send it for review.
- [ ] Once the app is live, update its store URL in the LevelPlay and Unity dashboards. Check that `app-ads.txt` is found (it can take 24 hours).
- [ ] Turn on the Remote Config parameters if you want to tune prices and pop-ups without an update (launch-todo §4; the built-in defaults already work).

## Phase 10: After launch

- [ ] Watch Android vitals (crashes, ANRs) and the Firebase Analytics events for the first week.
- [ ] Reply to reviews, and to the reports the website collects (docs/web-pages.md, "Handling reports and deletion requests").
- [ ] Add server purchase checks (launch-todo §7), if not done before launch.
- [ ] Turn on Firebase App Check for the website forms and the app once spam or abuse appears (docs/web-pages.md, "Turn on App Check").
- [ ] Later: a real leaderboard to replace the hidden one.

## Over-the-air updates (EAS Update)

JavaScript and asset changes (game logic, screens, texts, images, sounds) can reach players without a new Play release. Changes to native code still need a new build and a Play upload: a new native library, a config plugin, or a native setting in `app.config.ts`.

- **How it is set up.** `expo-updates` is installed. `app.config.ts` builds `updates.url` from `EAS_PROJECT_ID` (now the `@mukeshbuwade1/water-sort` project), and each `eas.json` build profile has a channel of the same name (`development`, `preview`, `production`).
- **Which builds take updates.** Only builds made from this repo after the setup (2026-12-07). A build takes updates only from the EAS project it was built with, so publish from the same account and project as the build. The first Play build (2026-12-05, other account) has no update support and never will.
- **Runtime version.** It is the `fingerprint` policy, a hash of the native project. A build only takes updates with the same fingerprint, so an update can't reach a build whose native code it doesn't match. Besides native code and `app.config.ts`, the hash covers the root `.gitignore`, the `package.json` scripts and the contents of `google-services.json`: changing any of them means a new build. (That is why `.eas/.gitignore`, not the root one, ignores what `eas env:pull` downloads.)
- **`google-services.json` on the machine that runs `eas build` or `eas update`.** EAS builds get the file from the `GOOGLE_SERVICES_JSON` file variable (production, Sensitive), but eas-cli never hands file variables to the machine running the command. Without a local copy, that machine's fingerprint lacks the file and doesn't match EAS's: `eas build` stops at "Configure expo-updates" with "Runtime version mismatch" (the first try at version code 3, 2026-12-24), and `eas update` publishes to a runtime that no build has. Before a production build or update, copy the file from EAS:

  ```bash
  node scripts/pull-google-services.mjs
  ```

  It works only while the variable's visibility is Sensitive or Plain text (EAS never hands out Secret ones), and it leaves `.env.local` and the files in `.eas/.env` as they were. The `preview` environment has no `GOOGLE_SERVICES_JSON`, so move the local file aside before a preview build or update.

- **Check before publishing.** This compares the local fingerprint, calculated the way `eas update` does, with a build's, and lists what differs if they don't match:

  ```bash
  node scripts/check-fingerprint.mjs --build-id <the build on Play>
  ```

  Without `--build-id` it uses the newest finished production build; `--environment preview` checks against preview builds.

- **How players get one.** The app checks for an update at each launch, downloads it in the background, and runs it from the next launch.
- **Publish** (Claude or you, from this Mac):

  ```bash
  npx eas-cli@latest update --channel production --environment production --input-dir dist-update --message "What changed"
  pnpm sentry:upload-update-maps production
  ```

  `--environment` is required. It bundles the EAS `production` variables, and local `.env` files are not used. Test with `--channel preview --environment preview` on a preview build first (and `pnpm sentry:upload-update-maps preview`).

  `--input-dir dist-update` keeps the update out of `dist/`: `eas update` empties the folder it bundles into, and `dist/` holds the downloaded Play builds. The second line uploads the update's source maps to Sentry (see "Updates and source maps" below).

- **Roll back** a bad update with `npx eas-cli@latest update:rollback`, or publish a fixed one.

## Crash and error monitoring (Sentry)

Crashlytics already reports crashes and uncaught errors. Sentry adds the screens' error boundary reports, every problem the game handles and keeps running through, and readable stack traces (source maps). It is off until the build has a DSN, so nothing changes for a build without one. **As of 2026-12-31 production has no DSN** (the production bundle and the `production` EAS environment have none), so the owner steps below are still to do.

- **What reports.** Release builds only (a development build never sends). Each report carries its environment, the EAS build profile (`preview` or `production`), so testers' issues stay apart from players'.
  - Native crashes and JavaScript errors from the moment the app starts: the config plugin's `useNativeInit` starts Sentry's native SDK in `MainApplication`, before the JavaScript loads.
  - Uncaught JavaScript errors and unhandled promise rejections.
  - The errors behind the "Something went wrong" screen (`reportError` in `src/native-firebase/report-error.ts` sends each one to Crashlytics and Sentry).
  - Every handled problem, as a **warning**: a save, read or cloud sync that failed, an ads or purchase step that failed, a level that could not be generated, fonts that did not load, and the rest. They go through `reportWarning` in `src/monitoring/report-warning.ts`, which logs the console warning and sends each message once per app session, so a repeating failure is one report, not hundreds. If one turns out to be noise, ignore or filter it in Sentry rather than in the code.
  - No tracing, screenshots, IP address or user data (`sendDefaultPii` is off); the options are in `src/monitoring/sentry-config.ts`, and `app.config.ts` writes the same ones into the native start-up options (a test keeps them equal).
- **Owner steps** (the code needs a Sentry account and project, which only you can create):
  1. [ ] Create a free Sentry account at sentry.io and a project of platform **React Native**. Copy its **DSN**, and note the organization slug and project slug.
  2. [ ] Create an **Organization Auth Token** (Settings, Developer Settings, Organization Tokens) for source map upload.
  3. [ ] As EAS environment variables for `preview` and `production` (not in `.env.local`), set `EXPO_PUBLIC_SENTRY_DSN` (plain text), `SENTRY_ORG`, `SENTRY_PROJECT`, and `SENTRY_AUTH_TOKEN` (visibility **sensitive**):

     ```bash
     npx eas-cli@latest env:create --name EXPO_PUBLIC_SENTRY_DSN --value "<dsn>" --environment preview --environment production --visibility plaintext
     npx eas-cli@latest env:create --name SENTRY_AUTH_TOKEN --value "<token>" --environment preview --environment production --visibility sensitive
     ```

     Set `SENTRY_ORG` and `SENTRY_PROJECT` the same way (plain text). Leave all four out of the `development` environment and `.env.local`: a development or local build must not have a DSN, because the native start-up has no off switch and would report it as production.

  4. [ ] Make a new build (preview first). With a DSN at build time the Sentry config plugin is added, which changes the native fingerprint: **this build can't take updates made before it**, and the first Play build should be made with it.
  5. [ ] Check it works in a preview build: temporarily throw in a screen (or use Sentry's "Test event" button for the project), and see the event in Sentry under the `preview` environment with a readable stack. Turning on airplane mode and opening the shop should also bring in warnings.
- **Updates and source maps.** A release build uploads its source maps itself; an update does not, so its errors show minified code until its maps are uploaded. After publishing with `--input-dir dist-update`, run `pnpm sentry:upload-update-maps production` (or `preview`). `scripts/upload-update-sourcemaps.mjs` runs Sentry's `sentry-expo-upload-sourcemaps` on `dist-update/` through `eas env:exec`, so it uses that EAS environment's `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`. Sentry matches each map to its bundle by Debug ID, so no release name is needed. Until the owner steps above are done it stops with a missing Sentry setting, and the update itself is unaffected.
- **Privacy.** Sentry is a second processor of crash data: add it to the privacy policy and answer the Play Data safety form's "crash logs" and "diagnostics" rows accordingly (collected, not linked to identity, for app functionality and analytics).

## Store listing text (entered in Play Console on 2026-12-24)

The full description's last paragraph changed on 2026-12-24 for the release with ads (it now mentions ads and No Ads). **You**: paste the new full description into Play Console's main store listing and save.

**App name** (24 of 30 characters): Water Sort: Liquid Color

**Short description** (70 of 80): Pour colored water between bottles until every bottle holds one color.

**Full description** (1,173 of 4,000):

```text
Water Sort: Liquid Color is a calm, colorful puzzle. Tap a bottle, tap another, and pour. Keep going until every bottle holds a single color.

HOW TO PLAY
• Tap a bottle to pick it up, then tap another bottle to pour into it.
• You can pour into an empty bottle, or onto the same color while there is room.
• Fill every bottle with one color to clear the level.

WHAT'S INSIDE
• Thousands of levels that grow from Easy to Medium, Hard and Pro, with up to 12 colors.
• A bonus level every ten levels, with an extra color.
• Hard and Pro levels are timed for an added challenge.
• Helpers when you are stuck: Undo, Reset, Hint and an extra bottle.
• Earn coins for every level you clear, and up to three stars for a clean solve.
• Daily rewards, win streaks and level chests.
• Bright, easy-to-tell colors, with screen reader labels for every bottle.
• Sound, music and vibration you can switch on or off.

PLAY RIGHT AWAY
No sign-up and no account. Just open the game and play.

Water Sort: Liquid Color is free to play and shows ads. Optional coin packs and a one-time No Ads purchase, which removes the banner and the ads between levels, are available as in-app purchases.
```

## Sources

- Testing requirement for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Review times: https://support.google.com/googleplay/android-developer/answer/9859654
- Target API level: https://developer.android.com/google/play/requirements/target-sdk
- Graphic assets: https://support.google.com/googleplay/android-developer/answer/9866151
- App content: https://support.google.com/googleplay/android-developer/answer/9859455
- Account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Play Billing setup: https://developer.android.com/google/play/billing/getting-ready
- Unity LevelPlay React Native integration: https://docs.unity.com/grow/levelplay/sdk/react/plugin-integration
