# Releasing Water Sort: Liquid Color on Google Play

Every task between today and a live Play Store listing, in order. **You** marks tasks that need your accounts or a decision. **Claude** marks code, builds, the website and text. Each phase needs the phases before it unless it says otherwise. [docs/launch-todo.md](launch-todo.md) has the details behind many steps, and section numbers like "launch-todo §6" point there.

Status as of 2026-12-04 (updated after Phase 2). Play facts were checked against Google's help pages on 2026-12-01 (see Sources).

## Where things stand

| Area                                                                            | Status                                                                                      |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Game, sign-in, shop, ads code                                                   | Done and merged; package `com.water.sort.game.puzzle`, version 1.0.0, targets API 36        |
| Launch fixes (website links, Leaderboard hidden, EAS config, release crash fix) | Done, committed and pushed (`e4150ef`); release build smoke-tested on Android 17            |
| Logo, app icon, splash, Play icon, feature graphic                              | Done (`store/play/`, copies in `~/Downloads/Water Sort Play Store/`)                        |
| Store screenshots                                                               | Done: six phone screenshots in `store/play/screenshots/` (1080 x 2337), copies in Downloads |
| Firebase project, Android app, Web app, sign-in providers, Firestore            | Done (`google-services.json` and `.env.local` are local and gitignored)                     |
| Firebase CLI login on this Mac                                                  | Not logged in here; only needed for future deploys such as `app-ads.txt`                    |
| Website and Firestore rules                                                     | **Live** at https://water-sort-517af.web.app (all pages 200); rules live (cloud save works) |
| EAS (Expo builds)                                                               | Project `@mukeshbuwade1/water-sort` created, Firebase config stored; no build yet           |
| AdMob                                                                           | Not set up; the app has no real ad IDs                                                      |
| Play Console app                                                                | Not created (as far as this repo knows)                                                     |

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

## Phase 2: Finish and commit the code (Claude, now)

- [x] Full checks passed (typecheck, lint and 1,454 tests; one timing test only passed on a re-run, because the machine was busy). The launch fixes are committed and pushed (`e4150ef`).
- [x] No "nearby devices" prompt in the release build on Android 17: `ACCESS_LOCAL_NETWORK` is granted automatically because the app targets API 36. Check again when the app moves to API 37.
- [x] Release-build smoke test on the emulator: no crash; Home has only Shop and Home tabs; levels 1 to 10 play; SAVE YOUR PROGRESS after level 5 and RATE WATER SORT after level 8; Settings and Profile links open the website in an in-app tab with the right details; the Shop waits for Play prices (expected until the products exist).
- [x] Six phone screenshots in `store/play/screenshots/` (level 10 board, level in progress, level complete, Home, Profile, Settings), 1080 x 2337 with the status bar cropped. Copies are in `~/Downloads/Water Sort Play Store/screenshots/`.
- [x] Website links in Settings and Profile (Feedback, Report a bug, Privacy policy, Terms; Delete my data for guests).
- [x] Leaderboard tab hidden; the screen is kept for later.
- [x] EAS project, `eas.json` profiles (`development`, `preview` APK, `production` App Bundle) and the Firebase variables in EAS.
- [x] Release crash at launch fixed: a keep rule for WorkManager's Room database through `expo-build-properties`.
- [x] Placeholders on the website replaced with the publisher details.

## Phase 3: Accounts and services (You; can run alongside Phase 2)

- [ ] **Firebase CLI login** on this Mac, so Claude can deploy later website changes such as `app-ads.txt` (it opens a browser):

  ```bash
  npx -y firebase-tools@14.27.0 login
  ```

- [ ] **Google sign-in consent screen** (Google Cloud console, Google Auth Platform for project `water-sort-517af`):
  - set the app name, support email, logo and privacy policy link;
  - set the audience to **In production**. While it says "Testing", only listed test users can sign in with Google.
- [ ] **AdMob** (launch-todo §5):
  - add the app as an unpublished Android app;
  - create one banner, one interstitial and one rewarded ad unit;
  - send Claude the app ID, the three unit IDs and your publisher ID (`pub-…`).
- [ ] **AdMob payments**: add payment details, or the app stays at "Getting ready".
- [ ] **AdMob consent messages** (Privacy & messaging): create and publish the European (GDPR) message, and the US state regulations message. The game shows Google's consent form, but AdMob only has a form to show once a message is published. Google requires a certified consent tool for ads in the EEA and UK.
- [ ] **Play Console payments profile** (Settings, Payments profile). In-app products need it.
- [x] Expo account: logged in on this Mac as `mukeshbuwade1`.
- [x] Firebase console setup: Android and Web apps, Anonymous and Google sign-in, Firestore in production mode, and the delete page's redirect on the Web OAuth client.

## Phase 4: Website and rules live (Claude, after the Firebase CLI login)

- [x] Website and Firestore rules deployed (2026-12-04). The release build's cloud save no longer reports `permission-denied`. For later changes:

  ```bash
  npx -y firebase-tools@14.27.0 deploy --only hosting,firestore:rules --project water-sort-517af
  ```

- [x] Every page answers 200 with the publisher details: `/`, `/privacy`, `/terms`, `/delete-account`, `/feedback`, `/report-bug`.
- [ ] Add `app-ads.txt` with the AdMob publisher ID and deploy it. It must sit at the root of the developer website named in the Play listing. Google hasn't confirmed that a `*.web.app` address counts, so connecting a custom domain to Firebase Hosting is safer (optional, about 1 hour plus DNS time).

## Phase 5: The first Play build

- [ ] **Claude**: put the AdMob IDs into EAS for `production` and `preview` (commands in launch-todo §5, or ask Claude).
- [ ] **You**: run the first production build. It asks to create the upload key; answer **Yes**:

  ```bash
  npx eas-cli@latest build --platform android --profile production
  ```

- [ ] **You**: back up the upload key from EAS (`npx eas-cli@latest credentials`, Android, production, download the keystore) and keep it somewhere safe outside the repo.
- [ ] **Claude**: get the upload key's SHA-1 from EAS. You then add it to the Firebase Android app. The app signing key's SHA-1 follows in Phase 6.

## Phase 6: Play Console setup (You, with texts from Claude)

- [ ] **Create app**: "Water Sort: Liquid Color", default language English (United States), Game, Free. Accept the declarations.
- [ ] **Main store listing**:
  - app name, short and full description (drafts below);
  - app icon `store/play/app-icon-512.png` and feature graphic `store/play/feature-graphic-1024x500.png`;
  - the phone screenshots in `store/play/screenshots/`.
- [ ] **Store settings**: category Game, Puzzle; contact email; website; privacy policy `https://water-sort-517af.web.app/privacy` (or your domain).
- [ ] **App content**, every form:
  - Privacy policy: the URL above.
  - Ads: yes.
  - App access: all features work without special access (sign-in is optional).
  - Content rating: the IARC questionnaire. No violence, gambling or user-generated content; it has ads and digital purchases.
  - Target audience and content: 13 and older. Answer the "appeals to children" question honestly; the bright art may prompt Google to ask more.
  - Data safety: the answers in launch-todo §8. The deletion URL is `https://water-sort-517af.web.app/delete-account`.
  - Advertising ID: yes, for advertising and analytics.
  - Government apps, financial features, health, news: none apply. Complete each form Play shows.
- [ ] **Countries and pricing**: the countries from Phase 1; the app is free.
- [ ] **Internal testing**: create a release, upload the `.aab` from Phase 5 by hand (the first upload can't be automated), add release notes, add testers by email list, and roll out.
- [ ] **App integrity**: copy the app signing key's SHA-1 into the Firebase Android app. Send Claude the new `google-services.json`; Claude updates it in EAS. Without this, Google sign-in fails in builds installed from Play.
- [ ] **In-app products** (after the upload): create the five products with the exact IDs and your prices, and activate them (launch-todo §6).
- [ ] **License testing**: add the testers' Google accounts, so purchases can be tested without real charges.
- [ ] Send the release for review (Publishing overview).

## Phase 7: Internal testing (You and Claude)

- [ ] **Claude**: make a new production build that has the AdMob IDs and the final `google-services.json`, if either changed after the first build. Upload it to internal testing.
- [ ] **You**: on a real phone, install from the internal testing link and check:
  - play a few levels, with sound and music on (nobody has listened to the generated audio yet);
  - the consent form, the banner, an interstitial after level 6, and the rewarded ads;
  - buy each coin pack and No Ads with test cards, cancel a purchase, then use RESTORE PURCHASES after reinstalling (launch-todo §6, step 6);
  - sign in with Google, sign out, sign in again, and delete the account;
  - the Feedback, Report a bug, Privacy and Terms links;
  - the SAVE YOUR PROGRESS pop-up after level 5 and the RATE WATER SORT pop-up after it.
- [ ] Read the pre-launch report (Play Console, Testing) and fix any crashes or accessibility warnings it finds.

## Phase 8: Closed testing (only for a personal account created after 13 November 2023)

- [ ] Create a closed testing track with the internal build, and invite at least 12 testers (a Google Group or an email list).
- [ ] Keep at least 12 testers opted in for 14 days in a row. Collect their feedback and fix what they find.
- [ ] Dashboard, **Apply for production**: answer the three-part questionnaire about the test. That review takes up to 7 days.

## Phase 9: Production launch

- [ ] Create the production release, ideally a staged rollout (for example 20%, then 100%), and send it for review.
- [ ] Once the app is live, link it to its Play listing in AdMob, which starts AdMob's readiness review (usually 2 to 3 days). Check that AdMob finds `app-ads.txt` (it can take 24 hours).
- [ ] Turn on the Remote Config parameters if you want to tune prices and pop-ups without an update (launch-todo §4; the built-in defaults already work).

## Phase 10: After launch

- [ ] Watch Android vitals (crashes, ANRs) and the Firebase Analytics events for the first week.
- [ ] Reply to reviews, and to the reports the website collects (docs/web-pages.md, "Handling reports and deletion requests").
- [ ] Add server purchase checks (launch-todo §7), if not done before launch.
- [ ] Turn on Firebase App Check for the website forms and the app once spam or abuse appears (docs/web-pages.md, "Turn on App Check").
- [ ] Later: a real leaderboard to replace the hidden one.

## Store listing text (drafts to review)

**App name** (24 of 30 characters): Water Sort: Liquid Color

**Short description** (70 of 80): Pour colored water between bottles until every bottle holds one color.

**Full description** (about 1,100 of 4,000):

```text
Water Sort: Liquid Color is a calm, colorful puzzle. Tap a bottle, tap another, and pour. Keep going until every bottle holds a single color.

HOW TO PLAY
• Tap a bottle to pick it up, then tap another bottle to pour into it.
• You can pour only onto the same color, and only while there is room.
• Fill every bottle with one color to clear the level.

WHAT'S INSIDE
• Thousands of levels that grow from Easy to Medium, Hard and Pro.
• A bonus level every ten levels, with an extra color.
• Timed levels for an added challenge as you progress.
• Helpers when you are stuck: Undo, Reset and an extra bottle.
• Earn coins as you clear levels and collect stars for clean solves.
• Bright, easy-to-tell colors, with screen reader labels for every bottle.
• Sound, music and vibration you can switch on or off.

SAVE YOUR PROGRESS
Play right away with no sign-up. Sign in with Google any time to keep your progress safe and continue on another phone.

Water Sort: Liquid Color is free to play. It shows ads and offers optional in-app purchases, including coin packs and a one-time No Ads purchase.
```

## Sources

- Testing requirement for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Review times: https://support.google.com/googleplay/android-developer/answer/9859654
- Target API level: https://developer.android.com/google/play/requirements/target-sdk
- Graphic assets: https://support.google.com/googleplay/android-developer/answer/9866151
- App content: https://support.google.com/googleplay/android-developer/answer/9859455
- Account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Play Billing setup: https://developer.android.com/google/play/billing/getting-ready
- AdMob readiness and app-ads.txt: https://support.google.com/admob/answer/10564477 and https://support.google.com/admob/answer/9363762
