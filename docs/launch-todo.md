# Launch to-do list

The console, store and server work that code cannot do, in order. Tick each item as it is done. Commands run from the repo root; put your own values in place of `<your-project-id>`.

## 1. Firebase project

- [x] Create the Firebase project.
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
- [x] Create the Firestore database in **production mode**, then deploy the security rules:

  ```sh
  npx firebase-tools deploy --only firestore:rules --project <your-project-id>
  ```

- [ ] Before a build with player schema 4 (free undos per player) reaches players, internal testing included, deploy the updated rules from the other Mac (the one with the Firebase CLI login), and redeploy the website so the privacy page update goes live. The rules live since 2026-12-19 take schema 1 to 3 (reward progress included) and reject schema 4 (see [`docs/web-pages.md`, "Deploy"](web-pages.md#deploy)). Builds already out keep working: the new rules still accept their schema 1 to 3 documents. See `docs/firebase.md` section 8, "Deploy order".

  ```sh
  npx firebase-tools deploy --only firestore:rules --project <your-project-id>
  ```

- [ ] App Check: register the Android app with Play Integrity. Enforcing App Check needs app code that is not built yet (React Native Firebase App Check, or a custom provider for the JS SDK), so leave enforcement off until then.
- [ ] Budget alerts: add Cloud Billing budget alerts on the project (needed on the Blaze plan), plus usage alerts for Firestore reads and writes.

## 2. Accounts and Google sign-in

Players start as anonymous guests, and the game no longer offers Google sign-in anywhere (the SAVE YOUR PROGRESS pop-up, and the Settings and Me sign-in rows, were removed; the decision is that players stay guests). The sign-in code stays for accounts linked by an earlier build. What follows describes it as it was built (Android only). Linking keeps the guest's uid and cloud save; signing in on a second phone switches to the account and merges that phone's progress into it. Until these steps are done, the account options show "Google sign-in isn't available in this version." (warning G1 in Metro names the reason).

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
4. [x] Deploy the updated `firestore.rules` (they now let the owner delete their document, and check `prompts`):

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
- [ ] Decide on Google consent mode for EEA and UK users, together with the ads consent (section 5).

The events the game logs (no event carries a display name, an email, a uid, a token or any free text, and no user ID or user property is set):

| Event                         | Params (all required)                                                                                                                                                                                                                                                                            | Logged when                                                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level_start`                 | `level`: integer 1-9999; `tier`: `'easy' \| 'medium' \| 'hard' \| 'pro'`                                                                                                                                                                                                                         | Once per play-area mount (a generated level appears). Not on Reset or REPLAY, and not on a redirected level.                                                         |
| `level_complete`              | `level`; `stars`: 1-3; `coins`: integer >= 0 (0 on a replay); `helper_uses`: integer >= 0; `seconds`: integer >= 0                                                                                                                                                                               | Once, when the level is won                                                                                                                                          |
| `level_fail`                  | `level`; `reason`: `'gave_up' \| 'timeout'`                                                                                                                                                                                                                                                      | Once, when the level fails (GIVE UP, or the countdown ends)                                                                                                          |
| `helper_used`                 | `kind`: `'undo' \| 'add_bottle' \| 'reset' \| 'hint'`; `cost`: integer >= 0 (coins charged; 0 for a free undo and for reset)                                                                                                                                                                     | Each time a helper actually applies, including from NO MOVES LEFT. Not when blocked for lack of coins, and not when RESET LEVEL is cancelled.                        |
| `out_of_hearts`               | none                                                                                                                                                                                                                                                                                             | Each time an OUT OF HEARTS panel opens (Home PLAY or hearts pill with no hearts, the redirect from a level with no hearts, game-screen TRY AGAIN with no hearts)     |
| `hearts_refill`               | none                                                                                                                                                                                                                                                                                             | Each successful REFILL purchase                                                                                                                                      |
| `coin_spend`                  | `item`: `'undo' \| 'add_bottle' \| 'refill' \| 'hint'`; `amount`: integer >= 1                                                                                                                                                                                                                   | Each time coins are actually spent                                                                                                                                   |
| `setting_changed`             | `key`: `'sound' \| 'music' \| 'vibration' \| 'reminders'`; `value`: `'on' \| 'off'`                                                                                                                                                                                                              | Each switch press in a Settings panel (Home or game); `reminders` only in Settings, on Android                                                                       |
| `ad_shown`                    | `format`: `'banner' \| 'interstitial' \| 'rewarded'`; `placement`: `'app_banner' \| 'level_complete' \| 'double_coins' \| 'free_heart' \| 'shop_coins' \| 'add_bottle' \| 'undo' \| 'hint'`                                                                                                      | Banner: the first load in each game-screen mount (refreshes log nothing more). Interstitial and rewarded: when the ad opens.                                         |
| `ad_failed`                   | `format`; `stage`: `'load' \| 'show'`; `reason`: `'no_fill' \| 'network' \| 'other'`                                                                                                                                                                                                             | Every failed load (banner: at most once per game-screen mount). Every failed show: `show()` rejecting, an error while showing, or no open in 5 s (2 s rewarded).     |
| `ad_opened_late`              | `format`; `placement`                                                                                                                                                                                                                                                                            | A full-screen ad that opened after its show had counted as failed (no open in time), so over what came next. Also logs `ad_shown`.                                   |
| `ad_reward_earned`            | `placement`: `'double_coins' \| 'free_heart' \| 'shop_coins' \| 'add_bottle' \| 'undo' \| 'hint'`; `amount`: integer >= 1 (coins for `double_coins`, 30 coins for the Shop's FREE COINS `shop_coins`, 1 heart for `free_heart`, 1 bottle for `add_bottle`, 1 undo for `undo`, 1 hint for `hint`) | The first reward of each rewarded ad shown                                                                                                                           |
| `purchase_started`            | `product`: `'coins_500' \| 'coins_1200' \| 'coins_2500' \| 'coins_6500' \| 'no_ads'`                                                                                                                                                                                                             | Each accepted tap on a Shop price button (Google Play's purchase sheet opens)                                                                                        |
| `purchase_completed`          | `product`                                                                                                                                                                                                                                                                                        | Once per first-time grant. Not for an acknowledged `no_ads` coming back (RESTORE PURCHASES or the Shop's silent check)                                               |
| `purchase_failed`             | `product`; `reason`: `'cancelled' \| 'already_owned' \| 'network' \| 'unavailable' \| 'verification' \| 'other'`                                                                                                                                                                                 | Once per failed purchase from the sheet (a cancel too), or a purchase from the sheet that fails verification or recording                                            |
| `sign_in_success`             | `method`: `'google'`; `result`: `'linked' \| 'switched'`; `placement`: `'prompt' \| 'settings' \| 'profile'`                                                                                                                                                                                     | Each successful Google sign-in (`switched`: the account already existed, and this phone's progress was merged into it)                                               |
| `sign_in_failed`              | `method`: `'google'`; `reason`: `'cancelled' \| 'no_account' \| 'network' \| 'unavailable' \| 'other'`; `placement`                                                                                                                                                                              | Each failed or cancelled Google sign-in                                                                                                                              |
| `sign_out`                    | none                                                                                                                                                                                                                                                                                             | Each finished sign-out                                                                                                                                               |
| `account_deleted`             | none                                                                                                                                                                                                                                                                                             | Each finished account deletion                                                                                                                                       |
| `rate_prompt_shown`           | `level`                                                                                                                                                                                                                                                                                          | The RATE WATER SORT pop-up is chosen at a break between levels                                                                                                       |
| `rate_prompt_result`          | `result`: `'rate' \| 'later'`                                                                                                                                                                                                                                                                    | Once per RATE WATER SORT pop-up, when it is finished                                                                                                                 |
| `reminder_prompt_shown`       | `level` (the level whose win brought it: 3 or later)                                                                                                                                                                                                                                             | Once per phone: the GET A REMINDER? pop-up showed between levels (Android 13 and later, before the game may post notifications)                                      |
| `reminder_prompt_result`      | `result`: `'allow' \| 'later'`                                                                                                                                                                                                                                                                   | When that pop-up closes (the close button and Android back count as `later`)                                                                                         |
| `reminder_permission`         | `result`: `'granted' \| 'denied'`; `placement`: `'prompt' \| 'settings'`                                                                                                                                                                                                                         | After Android's notification permission prompt, opened from the pop-up or the Reminders switch                                                                       |
| `reminder_opened`             | `day`: `1 \| 3 \| 7` (which reminder)                                                                                                                                                                                                                                                            | The player tapped a reminder                                                                                                                                         |
| `play_store_opened`           | `placement`: `'prompt' \| 'settings' \| 'profile'`                                                                                                                                                                                                                                               | The Play Store listing opened (the app, or the web listing) from the pop-up or RATE US                                                                               |
| `daily_reward_shown`          | `day`: integer 1-7                                                                                                                                                                                                                                                                               | Each time DAILY REWARD opens while today's reward can be claimed, by itself or from the calendar button. Not on the "come back tomorrow" view                        |
| `daily_reward_claimed`        | `day`; `coins`: integer 1-10000 (the day's Remote Config amount)                                                                                                                                                                                                                                 | Each successful CLAIM                                                                                                                                                |
| `streak_bonus`                | `streak`: integer >= 3 (the streak reached: 3, 5, 10, 15, 20, ...); `coins`: integer 1-10000 (the Remote Config bonus, even when the coin cap trims it)                                                                                                                                          | Each first-time level win whose new streak pays a bonus (not when that bonus is set to 0)                                                                            |
| `streak_saved`                | `streak`: integer >= 1; `cost`: integer 1-10000 (`streak_saver_cost_coins`)                                                                                                                                                                                                                      | Each successful KEEP STREAK on FAILED!                                                                                                                               |
| `streak_lost`                 | `streak`: integer >= 1 (the streak that was reset)                                                                                                                                                                                                                                               | Each time a win streak resets: a failed new level below the saver's minimum streak, or the saver declined (TRY AGAIN, Home or back on FAILED!, or leaving the level) |
| `level_chest_opened`          | `level`: integer 1-9999 (the level completed); `coins`: integer 1-10000 (the chest's Remote Config amount, even when the coin cap trims it); `hearts`: `5` for a big chest (full hearts, even when they were already full), `0` for a level chest                                                | Each chest paid: the first completion of a chest level above the last chest paid. Once per chest, when the win is recorded, whether or not the opening is watched    |
| screen view (`logScreenView`) | `screen_name` = `screen_class` = `'home' \| 'shop' \| 'me' \| 'settings' \| 'leaderboard' \| 'game'`                                                                                                                                                                                             | Each time the screen gains focus                                                                                                                                     |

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

| Firebase key                  | `RemoteSettings` field       | Default (from `economy.ts`)                                | Range (inclusive, whole numbers)                                                   |
| ----------------------------- | ---------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `free_undos_per_player`       | `freeUndosPerPlayer`         | `FREE_UNDOS_PER_PLAYER` (3)                                | 0-10 (in total per player, not per level)                                          |
| `undo_cost_coins`             | `undoCostCoins`              | `UNDO_COST_COINS` (50)                                     | 1-1000                                                                             |
| `hint_cost_coins`             | `hintCostCoins`              | `HINT_COST_COINS` (90)                                     | 1-1000                                                                             |
| `refill_lives_cost_coins`     | `refillLivesCostCoins`       | `REFILL_LIVES_COST_COINS` (150)                            | 1-10000                                                                            |
| `level_reward_easy`           | `levelRewardCoins.easy`      | `LEVEL_REWARD_COINS.easy` (10)                             | 0-1000                                                                             |
| `level_reward_medium`         | `levelRewardCoins.medium`    | `LEVEL_REWARD_COINS.medium` (15)                           | 0-1000                                                                             |
| `level_reward_hard`           | `levelRewardCoins.hard`      | `LEVEL_REWARD_COINS.hard` (25)                             | 0-1000                                                                             |
| `level_reward_pro`            | `levelRewardCoins.pro`       | `LEVEL_REWARD_COINS.pro` (40)                              | 0-1000                                                                             |
| `bonus_level_extra_coins`     | `bonusLevelExtraCoins`       | `BONUS_LEVEL_EXTRA_COINS` (10)                             | 0-1000                                                                             |
| `interstitial_every_n_levels` | `interstitialEveryNLevels`   | `INTERSTITIAL_EVERY_N_LEVELS` (2)                          | 1-100                                                                              |
| `first_interstitial_level`    | `firstInterstitialLevel`     | `FIRST_INTERSTITIAL_LEVEL` (6)                             | 1-9999                                                                             |
| `interstitial_min_seconds`    | `interstitialMinSeconds`     | `INTERSTITIAL_MIN_SECONDS` (90)                            | 0-3600                                                                             |
| `rewarded_coin_multiplier`    | `rewardedCoinMultiplier`     | `REWARDED_COIN_MULTIPLIER` (2)                             | 1-10                                                                               |
| `rate_prompt_delay_wins`      | `ratePromptDelayWins`        | `RATE_PROMPT_DELAY_WINS` (5)                               | 1-1000                                                                             |
| `rate_prompt_retry_wins`      | `ratePromptRetryWins`        | `RATE_PROMPT_RETRY_WINS` (10)                              | 1-1000                                                                             |
| `rate_prompt_max_shows`       | `ratePromptMaxShows`         | `RATE_PROMPT_MAX_SHOWS` (2)                                | 0-10 (0 turns the pop-up off)                                                      |
| `reminders_on`                | `remindersOn`                | `REMINDERS_ON` (1, in `src/reminders/reminder-times.ts`)   | 0-1 (0 sends no reminders; each phone cancels its scheduled ones at its next open) |
| `reminder_hour`               | `reminderHour`               | `REMINDER_HOUR` (19, in `src/reminders/reminder-times.ts`) | 0-23 (the local hour the reminders come at)                                        |
| `daily_reward_day_1`          | `dailyRewardCoins.0`         | `DAILY_REWARD_COINS[0]` (20)                               | 1-10000                                                                            |
| `daily_reward_day_2`          | `dailyRewardCoins.1`         | `DAILY_REWARD_COINS[1]` (30)                               | 1-10000                                                                            |
| `daily_reward_day_3`          | `dailyRewardCoins.2`         | `DAILY_REWARD_COINS[2]` (40)                               | 1-10000                                                                            |
| `daily_reward_day_4`          | `dailyRewardCoins.3`         | `DAILY_REWARD_COINS[3]` (50)                               | 1-10000                                                                            |
| `daily_reward_day_5`          | `dailyRewardCoins.4`         | `DAILY_REWARD_COINS[4]` (60)                               | 1-10000                                                                            |
| `daily_reward_day_6`          | `dailyRewardCoins.5`         | `DAILY_REWARD_COINS[5]` (80)                               | 1-10000                                                                            |
| `daily_reward_day_7`          | `dailyRewardCoins.6`         | `DAILY_REWARD_COINS[6]` (150)                              | 1-10000                                                                            |
| `streak_bonus_3_wins`         | `streakBonus3WinsCoins`      | `STREAK_BONUS_3_WINS_COINS` (20)                           | 0-10000 (0 gives no bonus at that streak)                                          |
| `streak_bonus_5_wins`         | `streakBonus5WinsCoins`      | `STREAK_BONUS_5_WINS_COINS` (50)                           | 0-10000 (0 gives no bonus at that streak)                                          |
| `streak_bonus_10_wins`        | `streakBonus10WinsCoins`     | `STREAK_BONUS_10_WINS_COINS` (120)                         | 0-10000 (0 gives no bonus at that streak)                                          |
| `streak_bonus_every_5_wins`   | `streakBonusEvery5WinsCoins` | `STREAK_BONUS_EVERY_5_WINS_COINS` (50)                     | 0-10000 (paid at 15, 20, 25 and so on; 0 gives no bonus there)                     |
| `level_chest_every_levels`    | `levelChestEveryLevels`      | `LEVEL_CHEST_EVERY_LEVELS` (10)                            | 1-1000                                                                             |
| `level_chest_coins`           | `levelChestCoins`            | `LEVEL_CHEST_COINS` (50)                                   | 1-10000                                                                            |
| `big_chest_every_levels`      | `bigChestEveryLevels`        | `BIG_CHEST_EVERY_LEVELS` (50)                              | 1-9999                                                                             |
| `big_chest_coins`             | `bigChestCoins`              | `BIG_CHEST_COINS` (200)                                    | 1-10000                                                                            |
| `streak_saver_cost_coins`     | `streakSaverCostCoins`       | `STREAK_SAVER_COST_COINS` (60)                             | 1-10000                                                                            |
| `streak_saver_min_streak`     | `streakSaverMinStreak`       | `STREAK_SAVER_MIN_STREAK` (3)                              | 1-1000                                                                             |

## 5. Ads (Unity LevelPlay, then AdMob)

The game shows a banner under every screen, paced interstitials after COMPLETED! and six rewarded offers (x2 COINS, FREE HEART, the Shop's FREE COINS, ADD BOTTLE, and UNDO and HINT for a player short of coins, all from one rewarded ad unit; ADD BOTTLE is paid only with an ad, never coins, and is free when the ad network has none), on Android only.

**Network plan.** The AdMob account is not approved yet, so ads are served by **Unity LevelPlay** (a mediation platform that anyone can sign up for, with Unity Ads as the first network). When AdMob is approved it is added as one more network inside LevelPlay (steps below), or the ads layer is switched back to AdMob directly. Google's consent form (UMP, from `react-native-google-mobile-ads`) collects consent in both cases, and the player's choice is passed to LevelPlay: consent only if they agreed to the personalised-ads purposes (IAB TCF 1, 3 and 4), not merely because the form was answered (`src/ads/load-mobile-ads.android.ts`).

**First release: ads on** (decided 2026-12-24). Set `EXPO_PUBLIC_ADS_ENABLED=true` and the four `EXPO_PUBLIC_LEVELPLAY_*` values in EAS for `preview` and `production`, and build with them: the switch is native (it unblocks the `AD_ID` and Privacy Sandbox `ACCESS_ADSERVICES_*` permissions in `app.config.ts` and changes the native fingerprint), so an over-the-air update can't turn ads on or off. `firebase.json` keeps Firebase Analytics' own Advertising ID collection off; only the ads SDKs use it. The privacy policy and terms (`web/`) describe the ads since 2026-12-24 and must be deployed before the build with ads reaches testers. For this release in Play Console:

- App content, Ads: "Yes, my app contains ads".
- Advertising ID: "Yes", used for Advertising or marketing (and Analytics, for ad measurement).
- In-app products: create and activate all five, `no_ads` included.
- Data safety: add the ads SDK entries (step 9) and the Advertising ID.

Every step below is needed before the first build with ads goes to testers, except the AdMob paragraph after step 12.

1. [ ] Create a Unity ID and open the LevelPlay dashboard (https://platform.levelplay.com). An individual can sign up with their own name.
2. [ ] In LevelPlay, add the Android app (package `com.water.sort.game.puzzle`, not yet live on Play). Copy the **app key**.
3. [ ] Create three ad units for it: Banner, Interstitial and Rewarded. Copy each ad unit ID.
4. [ ] Add Unity Ads as a network (Mediation, Setup, SDK Networks, Unity Ads): create a Unity Monetization project and enter its API key and organization core ID, or use the auto-setup tool. The adapter is already in the build (`plugins/with-levelplay.js`).
5. [ ] Set the values in `.env.local` (local builds) and as EAS environment variables for the preview and production environments (https://docs.expo.dev/eas/environment-variables/): The `EXPO_PUBLIC_ADS_ENABLED` and four LevelPlay values are set in EAS `preview` and `production` (checked 2026-12-26).

   ```sh
   npx eas-cli@latest env:set --name EXPO_PUBLIC_LEVELPLAY_APP_KEY --value <app-key> --environment production --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_LEVELPLAY_BANNER_ID --value <banner-unit-id> --environment production --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID --value <interstitial-unit-id> --environment production --visibility plaintext
   npx eas-cli@latest env:set --name EXPO_PUBLIC_LEVELPLAY_REWARDED_ID --value <rewarded-unit-id> --environment production --visibility plaintext
   ```

   The app key is not a secret (it ships inside the app). A missing or malformed key turns ads off (`notConfigured`, warning AD1); a missing unit ID turns off only that format (warning AD4).

6. [ ] Before testing on a physical phone, add it as a test device in the LevelPlay dashboard (Setup, Test devices, with the phone's advertising ID). Never tap live ads in your own app. In a development build, LevelPlay's test suite (`LevelPlay.launchTestSuite()`) shows each network's state.
7. [ ] Consent: the game shows Google's consent form (UMP). In AdMob, add the Android app, then in Privacy & messaging create and publish a European regulations (GDPR) message for it (AdMob doesn't open Privacy & messaging until the account is accepted: on 2026-12-26 it showed "Your account wasn't approved", so this step is blocked until the account details are corrected and resubmitted). In the message's ad partners (vendors), make sure Unity Ads and ironSource (LevelPlay) are listed: the form asks consent only for the partners in that list, and LevelPlay reads the result from it. Decide on a US state regulations message too, but publish one only together with code that passes its opt-out to LevelPlay (`LevelPlayPrivacySettings.setCCPA`), which the app doesn't do yet; until then the privacy policy offers only the phone's ad settings as the US opt-out. Set `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` in EAS to that app's real AdMob app ID: the consent form is looked up by the app ID in the manifest, and the build otherwise carries Google's sample app ID, so no form of yours can show. **Without a published message no form is shown and ads still load, including in the EEA and UK.** Google requires a certified consent tool for ads there. If the message can't be published before the closed test, leave the EEA, the UK and Switzerland out of the test's countries until it is.
8. [ ] Privacy policy (`web/`): ads, Unity LevelPlay, Unity Ads, the Advertising ID and the consent form are described since 2026-12-24 (and No Ads in the terms). Deploy the website, and check the policy is linked in Play Console.
9. [ ] Play Console, Data safety: add what the LevelPlay SDK and its networks collect and share, following Unity's guide (https://docs.unity.com/en-us/grow/levelplay/sdk/android/regulation-advanced-settings):
   - Device or other IDs (the Advertising ID);
   - App activity (app interactions);
   - App info and performance (diagnostics);
   - approximate location derived from the IP address.

   The purposes are advertising and analytics. Update the Advertising ID declaration to include advertising.

10. [ ] Play Console, App content, Ads: declare that the app contains ads.
11. [ ] Play Console, App content, Target audience and content: choose age groups of 13 and over only. If children are included, the Families policy needs more work before launch, which this code does not do: child-directed ad requests and Families-certified ad SDKs.
12. [ ] app-ads.txt: add the developer website to the Play store listing, and publish `https://<your-domain>/app-ads.txt` with the lines the ad networks show for the app.

Step 12 status (2027-01-01): `web/app-ads.txt` is live with the AdMob, Unity and ironSource lines; the Unity dashboard's App-ads URL is still empty (see prod-release-todo.md).

**AdMob (approved 2027-01-01), added inside LevelPlay:** done: three bidding ad units in AdMob, AdMob linked in LevelPlay (Log in with Google; bidder auto-setup left off) with a Google bidder instance per format in each ad unit's All Countries group, `admob-adapter` 5.21.0 in `plugins/with-levelplay.js` (with the Google package on its Next Gen backend; see [ads-playbook.md](ads-playbook.md) §1), Google AdMob in the privacy page, and Google's line in `web/app-ads.txt` (deployed). Still to do: ship a new native build and test it on a phone (consent form and all three formats). After the production release, link the Play listing in AdMob (Apps, Add store) to lift "Limited ad serving".

Testing notes:

- To force the consent form in a development build, put `EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY=EEA` in `.env.local`, restart Metro with `--clear`, and reset consent with `adb shell pm clear com.water.sort.game.puzzle`.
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
  - Device or other IDs: the app instance ID. Not the Advertising ID: `firebase.json` turns off Firebase Analytics' collection of it (the ads SDKs still use it; see the ads entry below).
  - Purpose: analytics.
  - Google acts as a service provider; check Google's Firebase data-disclosure guidance for Play.
- [ ] **Mixpanel:** the same App activity, plus Device or other IDs (Mixpanel's random install ID) and approximate location (from the IP address). Purpose: analytics. Mixpanel processes it as our service provider, so it counts as collected, not shared.
- [ ] **Crashlytics:** declare App info and performance: Crash logs and Diagnostics, plus Device or other IDs (the Crashlytics installation ID). Purpose: analytics (app stability). Google acts as a service provider.
- [ ] **Ads (Unity LevelPlay and Unity Ads):** declare what section 5 step 9 lists: Device or other IDs (the Advertising ID), App activity (app interactions), App info and performance (diagnostics) and approximate location. Purposes: advertising or marketing, analytics and fraud prevention. Shared (Unity uses the data as an independent controller); encrypted in transit. Check the list against Unity's current Data safety guidance before submitting.
- [ ] Answer "Yes" in Play Console's Advertising ID form, with the purposes advertising or marketing and analytics (section 5).
- [ ] **Reminders:** nothing more to declare. They are scheduled and shown on the phone, FCM push registration is off (`plugins/with-local-notifications-only.js`), and the only data is the `reminder_*` analytics events (App activity, above).
- [ ] **Purchases:** declare Financial info, Purchase history (the purchase analytics events in section 3; purpose: analytics). Payment itself is handled by Google Play.
