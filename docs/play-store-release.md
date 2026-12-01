# Publishing on Google Play: the checklist

The order to follow to get Water Sort: Liquid Color onto Google Play. Each step says who does it: **You** (needs your accounts or a decision) or **Claude** (code, builds and text, once you have done the steps before it). [docs/launch-todo.md](launch-todo.md) has the details behind many steps. Facts about Play were checked against Google's help pages on 2026-12-01.

## What "today" can mean

- **Today:** set up the app in Play Console, finish the listing and the App content forms, and publish the first build to **internal testing** (up to 100 testers). Google reviews an app's first release, even on internal testing, so allow from a few hours to a few days. Google says to allow up to a week.
- **Production depends on your developer account.** A **personal** account created after 13 November 2023 must run a **closed test with at least 12 testers, opted in for 14 days in a row**, before Play enables "Apply for production"; that review then takes up to 7 more days. An organization account, or a personal account created before that date, can send the first release straight to production, after a review of up to 7 days.
- So the realistic goal for today is internal testing done and the closed test started.

## Already done in the code

- Package `com.water.sort.game.puzzle`, version 1.0.0 (versionCode 1).
- Targets Android 16 (API 36), which Play requires for new apps since 31 August 2026.
- App icon, adaptive and themed icons and splash screen use the new logo (`assets/brand/`, rendered by `node scripts/render-brand.mjs`).
- The release manifest no longer asks to draw over other apps (`SYSTEM_ALERT_WINDOW` is blocked). The "nearby devices" prompt seen on the emulator only comes from development builds.
- In-app account deletion (Profile, DELETE ACCOUNT) and a deletion web page (`web/delete-account.html`).
- Store graphics: `store/play/app-icon-512.png` (512 x 512, 32-bit PNG) and `store/play/feature-graphic-1024x500.png` (24-bit PNG). Copies are in `~/Downloads/Water Sort Play Store/`.

## 1. Decisions and details (You, about 15 minutes)

- [ ] Check your developer account type and creation date (Play Console, Settings, Developer account). This decides whether the 12-tester closed test applies.
- [ ] Send the publisher name, contact email and country for the website and the store listing.
- [ ] Confirm the audience is 13 and older, so the app stays out of the Families programme.
- [ ] Decide the in-app product prices (four coin packs and No Ads).
- [ ] Decide what to do with the made-up Leaderboard: hide the tab for launch, or label it clearly as sample data. Made-up players presented as real ones risk Play's misleading-content rules.

## 2. Accounts and keys (You)

- [ ] **Firebase** (section 1 and 2 of launch-todo):
  - add a Web app and send its `firebaseConfig`;
  - turn on the Anonymous and Google sign-in providers;
  - create Firestore in production mode;
  - log in to the Firebase CLI on this Mac (it opens a browser): `npx -y firebase-tools@14.27.0 login`;
  - send the Web client ID from the Google provider settings.
- [ ] **Expo**: create a free Expo account and log in on this Mac with `npx eas-cli@latest login`. Builds and the upload signing key then live on EAS.
- [ ] **AdMob** (section 5): add the app as an unpublished Android app, create one banner, one interstitial and one rewarded ad unit, and send the app ID and the three unit IDs. Add payment details in AdMob, or the app stays "Getting ready". The readiness review starts once the app is linked to its Play listing (usually 2 to 3 days). Until then ads are limited.
- [ ] **Play Console, Settings, Payments profile**: link a payments profile, which in-app products need.

## 3. Code, website and build (Claude, once section 2 is in)

- [ ] Fill in the website placeholders, then deploy the site and `firestore.rules` together (`firebase deploy --only hosting,firestore:rules`). The rules must be live before any build talks to the real project.
- [ ] Add the in-app link to the privacy policy (Play requires the policy both in the listing and inside the app), plus links to feedback and bug reports in Settings and Profile.
- [ ] Hide or label the Leaderboard, as decided in section 1.
- [ ] Put the real config into the build: `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and the `EXPO_PUBLIC_ADMOB_*` IDs as EAS environment variables, and `google-services.json` as an EAS file variable (it stays out of git).
- [ ] Publish `app-ads.txt` on the website once the AdMob publisher ID is known. It must sit at the root of the developer website named in the Play listing. Google hasn't confirmed that a `*.web.app` address counts as that website, so a custom domain is safer.
- [ ] Create `eas.json` with a `production` profile (Android App Bundle, version code bumped on each build), then build: `npx eas-cli@latest build --platform android --profile production`.
- [ ] Smoke-test the release build on the emulator: launch, play a level, the Shop, ads, and sign-in once the SHA-1s below are added.

## 4. Play Console setup (You, with text from Claude)

- [ ] **Create app**: name "Water Sort: Liquid Color", default language English, type Game, Free. Accept the declarations.
- [ ] **Main store listing** (text drafts below):
  - app name, short description and full description;
  - app icon: `app-icon-512.png`; feature graphic: `feature-graphic-1024x500.png`;
  - phone screenshots: 2 to 8, PNG or JPEG, each side 320 to 3840 px, with the long side at most 2.3 times the short side. Claude can capture them from the emulator; the phone's 1080 x 2400 screens fit.
- [ ] **Store settings**: category Game, Puzzle; contact email; website; privacy policy URL `https://water-sort-517af.web.app/privacy`, or your custom domain.
- [ ] **App content** (every form must be finished before review):
  - Privacy policy: the URL above.
  - Ads: yes, the app contains ads.
  - App access: all functionality is available without special access (sign-in is optional).
  - Content rating: the IARC questionnaire (no violence, gambling or user-generated content; it has ads and digital purchases).
  - Target audience: 13 and older.
  - Data safety: answers in launch-todo section 8. The account deletion URL is `https://water-sort-517af.web.app/delete-account`.
  - Advertising ID: yes, used for advertising and analytics.
  - Government apps, financial features, health, news: none apply (in-app purchases of game items are not financial features). Complete each form that Play shows.
- [ ] **Upload the first build** (the first AAB must go in by hand): Testing, Internal testing, Create new release. Upload the AAB from EAS, add release notes, and add testers by email list.
- [ ] **App integrity**: copy the SHA-1 of the app signing key and of the upload key into the Firebase Android app. Then send a fresh `google-services.json` and rebuild, or Google sign-in fails in Play builds.
- [ ] **Monetize, Products, In-app products** (after the AAB with billing is uploaded): create `coins_500`, `coins_1200`, `coins_2500`, `coins_6500` and `no_ads` with your prices, and activate them (launch-todo section 6).
- [ ] **License testing**: add the testers' Google accounts so they can test purchases without being charged.
- [ ] Submit for review (Publishing overview, Send changes for review).

## 5. After internal testing

- [ ] Test on a real phone from the internal testing link: purchases with test cards, ads, sign-in, sign-out, delete account and RESTORE PURCHASES (launch-todo section 6, step 6).
- [ ] Personal account created after 13 November 2023: promote to **Closed testing**, invite at least 12 testers, and keep them opted in for 14 days. Then use **Apply for production** on the Dashboard.
- [ ] Production release; then link the app in AdMob to its Play listing.
- [ ] Soon after launch: server purchase checks (launch-todo section 7). Purchases are only checked on the phone until then.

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
