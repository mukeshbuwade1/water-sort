# Launch to-do list

The console, store and server work that code cannot do, in order. Tick each item as it is done. Commands run from the repo root; put your own values in place of `<your-project-id>`.

## 1. Firebase project

- [ ] Create the Firebase project.
- [ ] Register the Android app with package `com.water.sort.game.puzzle`.
- [ ] Register a Web app (Project settings, General, Your apps).
- [ ] Copy `.env.example` to `.env.local` and fill in the Web app's six `EXPO_PUBLIC_FIREBASE_*` values (see `docs/firebase.md` section 6):

  ```sh
  cp .env.example .env.local
  ```

- [ ] Download `google-services.json` from the Android app's settings to the repo root. It stays gitignored. Then rebuild the development build:

  ```sh
  npx expo prebuild --platform android --clean
  npx expo run:android --port 8082
  ```

- [ ] Check that the config now uses the file: the output must contain `"googleServicesFile":"./google-services.json"` and the `@react-native-firebase/app` plugin.

  ```sh
  npx expo config --json
  ```

- [ ] Before the first EAS build, arrange for `google-services.json` to reach EAS, for example as an EAS file environment variable (https://docs.expo.dev/eas/environment-variables/). It is gitignored, so EAS does not upload it, and `app.config.ts` currently checks only `./google-services.json`, so this needs a small config change.
- [ ] Enable Authentication, then turn on the Anonymous provider (Authentication, Sign-in method).
- [ ] Create the Firestore database in **production mode**, then deploy the security rules:

  ```sh
  npx firebase-tools deploy --only firestore:rules --project <your-project-id>
  ```

- [ ] Before a build with player schema 3 (reward progress) reaches players, internal testing included, deploy the updated rules from the other Mac (the one with the Firebase CLI login), and redeploy the website so the privacy page update goes live (see [`docs/web-pages.md`, "Deploy"](web-pages.md#deploy)). Builds already out keep working: the new rules still accept their schema 1 and 2 documents. See `docs/firebase.md` section 8, "Deploy order".

  ```sh
  npx firebase-tools deploy --only firestore:rules --project <your-project-id>
  ```

- [ ] App Check: register the Android app with Play Integrity. Enforcing App Check needs app code that is not built yet (React Native Firebase App Check, or a custom provider for the JS SDK), so leave enforcement off until then.
- [ ] Budget alerts: add Cloud Billing budget alerts on the project (needed on the Blaze plan), plus usage alerts for Firestore reads and writes.

## 2. Accounts and Google sign-in

Players start as anonymous guests and can link their progress to a Google account from the SAVE YOUR PROGRESS pop-up, Settings or Profile (Android only). Linking keeps the guest's uid and cloud save; signing in on a second phone switches to the account and merges that phone's progress into it. Until these steps are done, the account options show "Google sign-in isn't available in this version." (warning G1 in Metro names the reason).

1. [ ] Enable the Google provider (Authentication, Sign-in method). In its Web SDK configuration, copy the "Web client ID" into `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: in `.env.local` for local builds, and as an EAS environment variable for the preview and production environments:

   ```sh
   npx eas-cli@latest env:set --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value <your-web-client-id> --environment preview --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value <your-web-client-id> --environment production --visibility plaintext
   ```

   It looks like `123456789012-abc123.apps.googleusercontent.com`; a malformed value keeps sign-in off (`noClientId`).

2. [ ] Set up the Google Auth Platform branding in Google Cloud: the app name, a support email and the privacy policy link. The Sign in with Google sheet shows them.
3. [ ] Add these SHA-1 fingerprints to the Firebase Android app (Project settings, Your apps), then download `google-services.json` again to the repo root and rebuild (section 1):
   - the debug key, for local builds: `cd android && ./gradlew signingReport`, or `keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android`;
   - the upload key: `npx eas-cli@latest credentials`, or Play Console, App integrity;
   - the Play app signing key: Play Console, App integrity.
4. [ ] Deploy the updated `firestore.rules` (they now let the owner delete their document, and check `prompts`):

   ```sh
   npx firebase-tools deploy --only firestore:rules --project <your-project-id>
   ```

5. [ ] Host a web page where players can request account deletion (for players who no longer have the app), and enter its URL in Play Console (App content, Data safety, data deletion). In the app, Profile, DELETE ACCOUNT deletes the account and its saved progress. The page is built (`web/delete-account.html`, served at `/delete-account`); fill in its placeholders and deploy it with the rest of the site as described in [docs/web-pages.md](web-pages.md), "Before going live" and "Deploy". Its Google sign-in needs `https://water-sort-517af.web.app/__/auth/handler` in the OAuth client's redirect URIs.
6. [ ] Check the SIGN IN WITH GOOGLE button against Google's Sign in with Google branding guidelines; it uses the game's green button with the Google "G" glyph.
7. [ ] Test on a real device with the internal-testing build:
   - link a guest from the pop-up, Settings and Profile;
   - sign in on a second phone and check that the progress switches and merges;
   - cancel the sheet (nothing changes);
   - sign out, then sign in again and get the progress back;
   - delete the account (Credential Manager may ask for the account again).

## 3. Analytics

- [ ] Enable Google Analytics for the Firebase project (create or link a GA4 property). Add `google-services.json` and rebuild (section 1).
- [ ] DebugView: turn on debug mode for the app, open DebugView in the Firebase console, play a level and check the events in the table below.

  ```sh
  adb shell setprop debug.firebase.analytics.app com.water.sort.game.puzzle
  ```

  Turn debug mode off afterwards:

  ```sh
  adb shell setprop debug.firebase.analytics.app .none.
  ```

- [ ] Register the custom parameters as event-scoped custom definitions (Analytics, Custom definitions), or they will not show in reports: `level`, `tier`, `stars`, `coins`, `helper_uses`, `seconds`, `reason`, `kind`, `cost`, `item`, `amount`, `key`, `value`, `format`, `placement`, `stage`, `product`, `method`, `result`, `day`, `streak` and `hearts`.
- [ ] Decide on Google consent mode for EEA and UK users, together with the AdMob consent (section 5).

The events the game logs (no event carries a display name, an email, a uid, a token or any free text, and no user ID or user property is set):

| Event                         | Params (all required)                                                                                                                                                                                                                             | Logged when                                                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level_start`                 | `level`: integer 1-9999; `tier`: `'easy' \| 'medium' \| 'hard' \| 'pro'`                                                                                                                                                                          | Once per play-area mount (a generated level appears). Not on Reset or REPLAY, and not on a redirected level.                                                         |
| `level_complete`              | `level`; `stars`: 1-3; `coins`: integer >= 0 (0 on a replay); `helper_uses`: integer >= 0; `seconds`: integer >= 0                                                                                                                                | Once, when the level is won                                                                                                                                          |
| `level_fail`                  | `level`; `reason`: `'gave_up' \| 'timeout'`                                                                                                                                                                                                       | Once, when the level fails (GIVE UP, or the countdown ends)                                                                                                          |
| `helper_used`                 | `kind`: `'undo' \| 'add_bottle' \| 'reset'`; `cost`: integer >= 0 (coins charged; 0 for a free undo and for reset)                                                                                                                                | Each time a helper actually applies, including from NO MOVES LEFT and Settings REPLAY. Not when blocked for lack of coins, and not when RESET LEVEL is cancelled.    |
| `out_of_hearts`               | none                                                                                                                                                                                                                                              | Each time an OUT OF HEARTS panel opens (Home PLAY or hearts pill with no hearts, the redirect from a level with no hearts, game-screen TRY AGAIN with no hearts)     |
| `hearts_refill`               | none                                                                                                                                                                                                                                              | Each successful REFILL purchase                                                                                                                                      |
| `coin_spend`                  | `item`: `'undo' \| 'add_bottle' \| 'refill'`; `amount`: integer >= 1                                                                                                                                                                              | Each time coins are actually spent                                                                                                                                   |
| `setting_changed`             | `key`: `'sound' \| 'music' \| 'vibration'`; `value`: `'on' \| 'off'`                                                                                                                                                                              | Each switch press in a Settings panel (Home or game)                                                                                                                 |
| `ad_shown`                    | `format`: `'banner' \| 'interstitial' \| 'rewarded'`; `placement`: `'game_banner' \| 'level_complete' \| 'double_coins' \| 'free_heart' \| 'shop_coins'`                                                                                          | Banner: the first load in each game-screen mount (refreshes log nothing more). Interstitial and rewarded: when the ad opens.                                         |
| `ad_failed`                   | `format`; `stage`: `'load' \| 'show'`; `reason`: `'no_fill' \| 'network' \| 'other'`                                                                                                                                                              | Every failed load (for the banner, at most once per game-screen mount). Every failed show: `show()` rejecting, an error while showing, or no open within 2 s.        |
| `ad_reward_earned`            | `placement`: `'double_coins' \| 'free_heart' \| 'shop_coins'`; `amount`: integer >= 1 (coins for `double_coins`, 30 coins for the Shop's FREE COINS `shop_coins`, 1 heart for `free_heart`)                                                       | The first reward of each rewarded ad shown                                                                                                                           |
| `purchase_started`            | `product`: `'coins_500' \| 'coins_1200' \| 'coins_2500' \| 'coins_6500' \| 'no_ads'`                                                                                                                                                              | Each accepted tap on a Shop price button (Google Play's purchase sheet opens)                                                                                        |
| `purchase_completed`          | `product`                                                                                                                                                                                                                                         | Once per first-time grant. Not for an acknowledged `no_ads` coming back (RESTORE PURCHASES or the Shop's silent check)                                               |
| `purchase_failed`             | `product`; `reason`: `'cancelled' \| 'already_owned' \| 'network' \| 'unavailable' \| 'verification' \| 'other'`                                                                                                                                  | Once per failed purchase from the sheet (a cancel too), or a purchase from the sheet that fails verification or recording                                            |
| `sign_in_prompt_shown`        | `level`: integer 1-9999                                                                                                                                                                                                                           | The SAVE YOUR PROGRESS pop-up is chosen at a break between levels                                                                                                    |
| `sign_in_prompt_result`       | `result`: `'signed_in' \| 'not_now'`                                                                                                                                                                                                              | Once per SAVE YOUR PROGRESS pop-up, when it is finished                                                                                                              |
| `sign_in_success`             | `method`: `'google'`; `result`: `'linked' \| 'switched'`; `placement`: `'prompt' \| 'settings' \| 'profile'`                                                                                                                                      | Each successful Google sign-in (`switched`: the account already existed, and this phone's progress was merged into it)                                               |
| `sign_in_failed`              | `method`: `'google'`; `reason`: `'cancelled' \| 'no_account' \| 'network' \| 'unavailable' \| 'other'`; `placement`                                                                                                                               | Each failed or cancelled Google sign-in                                                                                                                              |
| `sign_out`                    | none                                                                                                                                                                                                                                              | Each finished sign-out                                                                                                                                               |
| `account_deleted`             | none                                                                                                                                                                                                                                              | Each finished account deletion                                                                                                                                       |
| `rate_prompt_shown`           | `level`                                                                                                                                                                                                                                           | The RATE WATER SORT pop-up is chosen at a break between levels                                                                                                       |
| `rate_prompt_result`          | `result`: `'rate' \| 'later'`                                                                                                                                                                                                                     | Once per RATE WATER SORT pop-up, when it is finished                                                                                                                 |
| `play_store_opened`           | `placement`: `'prompt' \| 'settings' \| 'profile'`                                                                                                                                                                                                | The Play Store listing opened (the app, or the web listing) from the pop-up or RATE US                                                                               |
| `daily_reward_shown`          | `day`: integer 1-7                                                                                                                                                                                                                                | Each time DAILY REWARD opens while today's reward can be claimed, by itself or from the calendar button. Not on the "come back tomorrow" view                        |
| `daily_reward_claimed`        | `day`; `coins`: integer 1-10000 (the day's Remote Config amount)                                                                                                                                                                                  | Each successful CLAIM                                                                                                                                                |
| `streak_bonus`                | `streak`: integer >= 3 (the streak reached: 3, 5, 10, 15, 20, ...); `coins`: integer 1-10000 (the Remote Config bonus, even when the coin cap trims it)                                                                                           | Each first-time level win whose new streak pays a bonus (not when that bonus is set to 0)                                                                            |
| `streak_saved`                | `streak`: integer >= 1; `cost`: integer 1-10000 (`streak_saver_cost_coins`)                                                                                                                                                                       | Each successful KEEP STREAK on FAILED!                                                                                                                               |
| `streak_lost`                 | `streak`: integer >= 1 (the streak that was reset)                                                                                                                                                                                                | Each time a win streak resets: a failed new level below the saver's minimum streak, or the saver declined (TRY AGAIN, Home or back on FAILED!, or leaving the level) |
| `level_chest_opened`          | `level`: integer 1-9999 (the level completed); `coins`: integer 1-10000 (the chest's Remote Config amount, even when the coin cap trims it); `hearts`: `5` for a big chest (full hearts, even when they were already full), `0` for a level chest | Each chest paid: the first completion of a chest level above the last chest paid. Once per chest, when the win is recorded, whether or not the opening is watched    |
| screen view (`logScreenView`) | `screen_name` = `screen_class` = `'home' \| 'shop' \| 'leaderboard' \| 'game'`                                                                                                                                                                    | Each time the screen gains focus                                                                                                                                     |

### Mixpanel

The app sends every event in the table above, and each screen view as `screen_view` with a `screen_name` property, to Mixpanel as well as Firebase. It uses Mixpanel's JavaScript mode (no native code; its Android module is excluded from autolinking in `package.json`), sets no user ID, and adds `$app_version_string` to every event. Mixpanel is off in any build without a token.

- [ ] Create a Mixpanel project for the game. Pick its data residency (US, EU or India) when you create it: it can't be changed later.
- [ ] Optional: create a second project for development, so test events stay out of the real one.
- [ ] Copy the project token (Project settings, Access keys) into EAS. Add the region too if it isn't US (`eu` or `in`):

  ```sh
  npx eas-cli@latest env:set --name EXPO_PUBLIC_MIXPANEL_TOKEN --value <your-project-token> --environment production --visibility plaintext
  npx eas-cli@latest env:set --name EXPO_PUBLIC_MIXPANEL_TOKEN --value <your-project-token> --environment preview --visibility plaintext
  npx eas-cli@latest env:set --name EXPO_PUBLIC_MIXPANEL_REGION --value <eu-or-in> --environment production --visibility plaintext
  ```

  A token is not a secret (it ships inside the app), so plaintext is fine. For local builds, put the same names in `.env.local`.

- [ ] Set the project's data retention to 24 months, or change the Mixpanel line in the privacy page's section 8 to match.
- [ ] Check: play a level in a build with the token, then look for `level_start` in Mixpanel's Events view (events go out in batches about every 10 seconds).

Warnings: A2 (a Mixpanel call failed; Mixpanel turns off for the session), A3 (`EXPO_PUBLIC_MIXPANEL_REGION` isn't `us`, `eu` or `in`; Mixpanel stays off so events never go to the wrong region) and A4 (Mixpanel already holds 500 unsent events, usually because the phone is offline; new events skip Mixpanel until they go out, so its queue can't grow without limit).

### Crashlytics

Crashlytics is part of React Native Firebase and is set up whenever `google-services.json` is (its config plugin follows the app plugin in `app.config.ts`). It starts with the app (`startNativeFirebase()` in the root layout) and reports native crashes, uncaught JS errors and, in release builds, unhandled promise rejections. Collection is off in debug builds. No user ID or custom key is set.

- [ ] In the Firebase console, open Crashlytics once so it is enabled for the Android app.
- [ ] Check after the first release build: Crashlytics needs one launch of a release build (EAS `preview` or `production`, or `npx expo run:android --variant release`) before its dashboard leaves "waiting for data". Release builds upload the R8 mapping file through the Crashlytics Gradle plugin, so stack traces read normally.

## 4. Remote Config

- [ ] In Remote Config, create every parameter in the table below as type **Number**, with the same key and default value. Then publish the changes.
- [ ] Know when changes apply: on the first launch after the player's next successful fetch. Each launch uses the values fetched on an earlier launch, and release builds fetch at most every 12 hours (development builds every minute). A price never changes during a session.
- [ ] Know what happens to bad values: an out-of-range or non-numeric value is ignored, and that parameter uses its default (Metro shows warning R3 in a development build).

| Firebase key                  | `RemoteSettings` field       | Default (from `economy.ts`)            | Range (inclusive, whole numbers)                               |
| ----------------------------- | ---------------------------- | -------------------------------------- | -------------------------------------------------------------- |
| `free_undos_per_attempt`      | `freeUndosPerAttempt`        | `FREE_UNDOS_PER_ATTEMPT` (3)           | 0-10                                                           |
| `undo_cost_coins`             | `undoCostCoins`              | `UNDO_COST_COINS` (10)                 | 1-1000                                                         |
| `add_bottle_cost_coins`       | `addBottleCostCoins`         | `ADD_BOTTLE_COST_COINS` (100)          | 1-10000                                                        |
| `refill_lives_cost_coins`     | `refillLivesCostCoins`       | `REFILL_LIVES_COST_COINS` (150)        | 1-10000                                                        |
| `level_reward_easy`           | `levelRewardCoins.easy`      | `LEVEL_REWARD_COINS.easy` (10)         | 0-1000                                                         |
| `level_reward_medium`         | `levelRewardCoins.medium`    | `LEVEL_REWARD_COINS.medium` (15)       | 0-1000                                                         |
| `level_reward_hard`           | `levelRewardCoins.hard`      | `LEVEL_REWARD_COINS.hard` (25)         | 0-1000                                                         |
| `level_reward_pro`            | `levelRewardCoins.pro`       | `LEVEL_REWARD_COINS.pro` (40)          | 0-1000                                                         |
| `bonus_level_extra_coins`     | `bonusLevelExtraCoins`       | `BONUS_LEVEL_EXTRA_COINS` (10)         | 0-1000                                                         |
| `interstitial_every_n_levels` | `interstitialEveryNLevels`   | `INTERSTITIAL_EVERY_N_LEVELS` (3)      | 1-100                                                          |
| `first_interstitial_level`    | `firstInterstitialLevel`     | `FIRST_INTERSTITIAL_LEVEL` (6)         | 1-9999                                                         |
| `interstitial_min_seconds`    | `interstitialMinSeconds`     | `INTERSTITIAL_MIN_SECONDS` (180)       | 0-3600                                                         |
| `rewarded_coin_multiplier`    | `rewardedCoinMultiplier`     | `REWARDED_COIN_MULTIPLIER` (2)         | 1-10                                                           |
| `sign_in_prompt_first_level`  | `signInPromptFirstLevel`     | `SIGN_IN_PROMPT_FIRST_LEVEL` (5)       | 1-9999                                                         |
| `sign_in_prompt_every_levels` | `signInPromptEveryLevels`    | `SIGN_IN_PROMPT_EVERY_LEVELS` (10)     | 1-1000                                                         |
| `sign_in_prompt_max_shows`    | `signInPromptMaxShows`       | `SIGN_IN_PROMPT_MAX_SHOWS` (3)         | 0-10 (0 turns the pop-up off)                                  |
| `rate_prompt_delay_wins`      | `ratePromptDelayWins`        | `RATE_PROMPT_DELAY_WINS` (3)           | 1-1000                                                         |
| `rate_prompt_retry_wins`      | `ratePromptRetryWins`        | `RATE_PROMPT_RETRY_WINS` (10)          | 1-1000                                                         |
| `rate_prompt_max_shows`       | `ratePromptMaxShows`         | `RATE_PROMPT_MAX_SHOWS` (2)            | 0-10 (0 turns the pop-up off)                                  |
| `daily_reward_day_1`          | `dailyRewardCoins.0`         | `DAILY_REWARD_COINS[0]` (20)           | 1-10000                                                        |
| `daily_reward_day_2`          | `dailyRewardCoins.1`         | `DAILY_REWARD_COINS[1]` (30)           | 1-10000                                                        |
| `daily_reward_day_3`          | `dailyRewardCoins.2`         | `DAILY_REWARD_COINS[2]` (40)           | 1-10000                                                        |
| `daily_reward_day_4`          | `dailyRewardCoins.3`         | `DAILY_REWARD_COINS[3]` (50)           | 1-10000                                                        |
| `daily_reward_day_5`          | `dailyRewardCoins.4`         | `DAILY_REWARD_COINS[4]` (60)           | 1-10000                                                        |
| `daily_reward_day_6`          | `dailyRewardCoins.5`         | `DAILY_REWARD_COINS[5]` (80)           | 1-10000                                                        |
| `daily_reward_day_7`          | `dailyRewardCoins.6`         | `DAILY_REWARD_COINS[6]` (150)          | 1-10000                                                        |
| `streak_bonus_3_wins`         | `streakBonus3WinsCoins`      | `STREAK_BONUS_3_WINS_COINS` (20)       | 0-10000 (0 gives no bonus at that streak)                      |
| `streak_bonus_5_wins`         | `streakBonus5WinsCoins`      | `STREAK_BONUS_5_WINS_COINS` (50)       | 0-10000 (0 gives no bonus at that streak)                      |
| `streak_bonus_10_wins`        | `streakBonus10WinsCoins`     | `STREAK_BONUS_10_WINS_COINS` (120)     | 0-10000 (0 gives no bonus at that streak)                      |
| `streak_bonus_every_5_wins`   | `streakBonusEvery5WinsCoins` | `STREAK_BONUS_EVERY_5_WINS_COINS` (50) | 0-10000 (paid at 15, 20, 25 and so on; 0 gives no bonus there) |
| `level_chest_every_levels`    | `levelChestEveryLevels`      | `LEVEL_CHEST_EVERY_LEVELS` (10)        | 1-1000                                                         |
| `level_chest_coins`           | `levelChestCoins`            | `LEVEL_CHEST_COINS` (50)               | 1-10000                                                        |
| `big_chest_every_levels`      | `bigChestEveryLevels`        | `BIG_CHEST_EVERY_LEVELS` (50)          | 1-9999                                                         |
| `big_chest_coins`             | `bigChestCoins`              | `BIG_CHEST_COINS` (200)                | 1-10000                                                        |
| `streak_saver_cost_coins`     | `streakSaverCostCoins`       | `STREAK_SAVER_COST_COINS` (60)         | 1-10000                                                        |
| `streak_saver_min_streak`     | `streakSaverMinStreak`       | `STREAK_SAVER_MIN_STREAK` (3)          | 1-1000                                                         |

## 5. AdMob

The game shows a banner on the game screen, paced interstitials after COMPLETED! and three rewarded offers (x2 COINS, FREE HEART and the Shop's FREE COINS, all from one rewarded ad unit), on Android only. Until the steps below are done, development builds use Google's test ads and the sample app ID (`ca-app-pub-3940256099942544~3347511713`).

**First release: no ads.** The AdMob account is still being verified, so the first release ships with ads switched off. Leave `EXPO_PUBLIC_ADS_ENABLED` unset (and the AdMob IDs empty) in EAS. The app then never starts the Mobile Ads SDK: no consent form and no ad requests. It hides x2 COINS, FREE HEART, FREE COINS and the NO ADS offer on Home, and the Shop doesn't sell No Ads. The package stays in the app, with Google's sample app ID in the manifest, but it is never started. A build without ads also blocks the `com.google.android.gms.permission.AD_ID` permission and the Privacy Sandbox `android.permission.ACCESS_ADSERVICES_*` permissions (`app.config.ts`), and `firebase.json` turns off Firebase Analytics' Advertising ID collection, so the app doesn't use the Advertising ID at all. For this release in Play Console:

- App content, Ads: "No, my app does not contain ads".
- In-app products: don't create or activate `no_ads` yet. The Shop sells only the four coin packs.
- Data safety: leave out the Google Mobile Ads entries (step 11) and the Advertising ID.
- Advertising ID: "No". Play checks this against the manifest, which has no `AD_ID` (or `ACCESS_ADSERVICES_AD_ID`) permission.

To turn ads on in a later release: finish the steps below, set `EXPO_PUBLIC_ADS_ENABLED` to `true` and the IDs in EAS, and rebuild with a higher version code (ads need a new native build: the switch also brings back the `AD_ID` permission and changes the native fingerprint, so an over-the-air update can't turn ads on). Decide whether Firebase Analytics may use the Advertising ID again (`google_analytics_adid_collection_enabled` in `firebase.json`). Then update the privacy policy and terms (`web/`), the store description and the Play Console answers above.

1. [ ] Create the AdMob account with the Google account that owns the Play Console developer account.
2. [ ] Add the Android app in AdMob. To "Is the app listed on a supported app store?" answer **No** while the app is only on internal or closed testing: AdMob links only publicly available Play apps. Use the store name, Water Sort: Liquid Color. Copy the app ID (`ca-app-pub-…~…`). Until the app is public, linked and reviewed (status Requires review, then Getting ready, then Ready), real ads serve little or not at all, so testers mostly see no ads; register test devices (step 5) to see test ads with the real unit IDs.
3. [ ] Set `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` to that ID as an EAS environment variable (https://docs.expo.dev/eas/environment-variables/) for the preview and production environments, and in `.env.local` for local release builds:

   ```sh
   npx eas-cli@latest env:set --name EXPO_PUBLIC_ADMOB_ANDROID_APP_ID --value <your-app-id> --environment preview --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_ADMOB_ANDROID_APP_ID --value <your-app-id> --environment production --visibility plaintext
   ```

   Then rebuild the native project, and check that the config shows the real ID as the `react-native-google-mobile-ads` plugin's `androidAppId`:

   ```sh
   npx expo prebuild --platform android --clean
   npx expo config --json
   ```

   A missing or malformed value falls back to the sample ID, with only a warning at config time, so check this before every release.

4. [ ] Create three ad units: Banner, Interstitial and Rewarded. For the rewarded unit, set the reward to amount 1, item `reward`; the game decides the real reward. Set `EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID`, `EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID` and `EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID` the same way (`ca-app-pub-…/…`), for example:

   ```sh
   npx eas-cli@latest env:set --name EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID --value <your-banner-unit-id> --environment production --visibility plaintext
   ```

   Development builds always use Google's test ads. Release builds use only these IDs, and a missing one turns that ad off (warning AD4).

5. [ ] Before testing a release build on a physical phone, add the phone as a test device in AdMob (Settings, Test devices). Never tap live ads in your own app.
6. [ ] app-ads.txt: add the developer website to the Play store listing. Publish `https://<your-domain>/app-ads.txt` with the line AdMob shows for the app. Then wait until AdMob shows the file as verified.
7. [ ] Privacy & messaging: create and publish a European regulations (GDPR) message for the Android app, covering the EEA, the UK and Switzerland. Decide whether to add a US state regulations message too. The app shows these through the UMP SDK.
8. [ ] Privacy policy: publish one that mentions ads, AdMob and the Advertising ID. Link it in Play Console and in the GDPR message.
9. [ ] Play Console, App content, Ads: declare that the app contains ads.
10. [ ] Play Console, App content, Target audience and content: choose age groups of 13 and over only. If children are included, the Families policy needs more work before launch, which this code does not do: child-directed ad requests and Families-certified ad SDKs.
11. [ ] Play Console, Data safety: add what the Google Mobile Ads SDK collects and shares, following https://developers.google.com/admob/android/privacy/play-data-disclosure:
    - Device or other IDs (the Advertising ID);
    - App activity (app interactions);
    - App info and performance (diagnostics);
    - approximate location derived from the IP address.

    The purposes are advertising and analytics. Update the Advertising ID declaration in section 8 to include advertising.

12. [ ] AdMob Blocking controls: set the maximum ad content rating to suit the audience.

Testing notes:

- Emulators are test devices automatically.
- To force the consent form in a development build, put `EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY=EEA` in `.env.local`, restart Metro with `--clear`, and reset consent with `adb shell pm clear com.water.sort.game.puzzle`.
- Release builds ignore the variable.

## 6. Google Play

The Shop sells four coin packs and No Ads through Google Play Billing, on Android only. Until step 4 is done, the Shop shows every item as "Unavailable" (expected on the emulator and in Expo Go).

1. [ ] Create the app in Play Console with package `com.water.sort.game.puzzle` (free app; complete the App content declarations from sections 5 and 8).
2. [ ] Set up a payments profile (merchant account), which Play needs before paid products.
3. [ ] Upload a signed release build (AAB) to the Internal testing track. Create `eas.json`, then build:

   ```sh
   npx eas-cli@latest build:configure
   npx eas-cli@latest build --platform android --profile production
   ```

   Play lets you create in-app products only after a build with the billing permission is uploaded.

4. [ ] Create five one-time in-app products with exactly these ids:
   - `coins_500`, `coins_1200`, `coins_2500` and `coins_6500` (the game consumes them, granting 500, 1,200, 2,500 and 6,500 coins);
   - `no_ads` (never consumed; it removes the banner and interstitials and keeps reward ads).

   Set the prices (the game shows the store's localized prices and never hard-codes them), leave multi-quantity off, and activate them.

5. [ ] Add license testers (Settings, License testing) and add the same accounts as Internal testing testers, accepting the opt-in link.
6. [ ] Test real purchases on a physical device, or a Play-enabled emulator signed in to Play Store as a tester, with the build installed from the internal testing link:
   - each coin pack adds its coins once, and the same pack can be bought again;
   - No Ads shows OWNED and stops the banner and interstitials, while reward ads stay;
   - after `adb shell pm clear com.water.sort.game.puzzle`, RESTORE PURCHASES brings back No Ads;
   - cancelling does nothing;
   - the "slow test card" shows "Purchase pending" and then grants;
   - the "declined" test card shows the error panel.
7. [ ] Before launch, do section 7 (plan feature 18, server verification).

## 7. Purchase checking on a server (plan feature 18, later)

- [ ] Write a Cloud Function (it needs the Blaze plan) that verifies each Google Play purchase with the Google Play Developer API (`purchases.products.get`). It uses a service account that has access in Play Console.
- [ ] Record entitlements (`no_ads`) and granted coins per purchase token in a Firestore collection that clients cannot write to, so each token grants once.
- [ ] Make the app's purchase flow call the function before granting anything: replace the body of `verifyPurchase` in `src/shop/verify-purchase.ts` with the server call. It already runs before anything is granted or finished, and again before No Ads is turned back on for a purchase granted before, so its callers do not change.
- [ ] Have the function confirm that the purchase token was bought as the product the app reports (the product in the Play API response must match). The app's saved list of granted tokens does not record which product each was for, so this check is what stops an old coin-pack purchase from being replayed as No Ads.
- [ ] Later: handle refunds and revocations with the Voided Purchases API or real-time developer notifications.
- [ ] Keep the service-account key only in the Function's secret storage, never in the app, the repo or an `EXPO_PUBLIC_` variable.

## 8. Play data safety

- [ ] **Cloud save (Firestore):** declare game progress (levels, stars), coins, hearts, settings, the display name (a nickname: Personal info, Name) and the Firebase user ID (Device or other IDs).
  - Purpose: app functionality.
  - Collected and not shared; encrypted in transit.
  - Deletable in the app (Profile, DELETE ACCOUNT) and through the web page from section 2.
- [ ] **Accounts (Firebase Auth, Google sign-in):** declare the email address (Personal info, Email address), collected for account management (app functionality), and the Google account id (Device or other IDs).
  - Collected and not shared; encrypted in transit.
  - Deletable in the app (Profile, DELETE ACCOUNT) and through the web page from section 2.
- [ ] **Analytics:** declare:
  - App activity (the in-app events in section 3);
  - App info and performance;
  - Device or other IDs: the app instance ID. Not the Advertising ID: a build without ads blocks the `com.google.android.gms.permission.AD_ID` and `ACCESS_ADSERVICES_*` permissions and `firebase.json` turns off its collection.
  - Purpose: analytics.
  - Google acts as a service provider; check Google's Firebase data-disclosure guidance for Play.
- [ ] **Mixpanel:** the same App activity, plus Device or other IDs (Mixpanel's random install ID) and approximate location (from the IP address). Purpose: analytics. Mixpanel processes it as our service provider, so it counts as collected, not shared.
- [ ] **Crashlytics:** declare App info and performance: Crash logs and Diagnostics, plus Device or other IDs (the Crashlytics installation ID). Purpose: analytics (app stability). Google acts as a service provider.
- [ ] Answer "No" in Play Console's Advertising ID form while ads are off (section 5).
- [ ] **Purchases:** declare Financial info, Purchase history (the purchase analytics events in section 3; purpose: analytics). Payment itself is handled by Google Play.
