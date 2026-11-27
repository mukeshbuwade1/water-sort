# Launch to-do list

The console, store and server work that code cannot do, in order. Tick each item as it is done. Commands run from the repo root; put your own values in place of `<your-project-id>`.

## 1. Firebase project

- [ ] Create the Firebase project.
- [ ] Register the Android app with package `com.water.sort.puzzle.game`.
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

- [ ] App Check: register the Android app with Play Integrity. Enforcing App Check needs app code that is not built yet (React Native Firebase App Check, or a custom provider for the JS SDK), so leave enforcement off until then.
- [ ] Budget alerts: add Cloud Billing budget alerts on the project (needed on the Blaze plan), plus usage alerts for Firestore reads and writes.

## 2. Guest accounts

Every player is an anonymous guest. Progress is lost on reinstall, on clearing the app's data or on a new phone, and the old progress stays in `users/{oldUid}`. This lasts until Google sign-in with account linking is added.

- [ ] Decide whether launch needs Google sign-in with account linking.
- [ ] Say how progress is kept (and when it is lost) in the store listing or FAQ.
- [ ] Play asks apps with accounts for a way to request data deletion: decide on a deletion request path.

## 3. Analytics

- [ ] Enable Google Analytics for the Firebase project (create or link a GA4 property). Add `google-services.json` and rebuild (section 1).
- [ ] DebugView: turn on debug mode for the app, open DebugView in the Firebase console, play a level and check the events in the table below.

  ```sh
  adb shell setprop debug.firebase.analytics.app com.water.sort.puzzle.game
  ```

  Turn debug mode off afterwards:

  ```sh
  adb shell setprop debug.firebase.analytics.app .none.
  ```

- [ ] Register the custom parameters as event-scoped custom definitions (Analytics, Custom definitions), or they will not show in reports: `level`, `tier`, `stars`, `coins`, `helper_uses`, `seconds`, `reason`, `kind`, `cost`, `item`, `amount`, `key` and `value`.
- [ ] Decide on Google consent mode for EEA and UK users, together with the AdMob consent (section 5).

The events the game logs (no event carries a display name, a uid or any free text, and no user ID or user property is set):

| Event                         | Params (all required)                                                                                              | Logged when                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level_start`                 | `level`: integer 1-9999; `tier`: `'easy' \| 'medium' \| 'hard' \| 'pro'`                                           | Once per play-area mount (a generated level appears). Not on Reset or REPLAY, and not on a redirected level.                                                      |
| `level_complete`              | `level`; `stars`: 1-3; `coins`: integer >= 0 (0 on a replay); `helper_uses`: integer >= 0; `seconds`: integer >= 0 | Once, when the level is won                                                                                                                                       |
| `level_fail`                  | `level`; `reason`: `'gave_up' \| 'timeout'`                                                                        | Once, when the level fails (GIVE UP, or the countdown ends)                                                                                                       |
| `helper_used`                 | `kind`: `'undo' \| 'add_bottle' \| 'reset'`; `cost`: integer >= 0 (coins charged; 0 for a free undo and for reset) | Each time a helper actually applies, including from NO MOVES LEFT and Settings REPLAY. Not when blocked for lack of coins, and not when RESET LEVEL is cancelled. |
| `out_of_hearts`               | none                                                                                                               | Each time an OUT OF HEARTS panel opens (Home PLAY or hearts pill with no hearts, the redirect from a level with no hearts, game-screen TRY AGAIN with no hearts)  |
| `hearts_refill`               | none                                                                                                               | Each successful REFILL purchase                                                                                                                                   |
| `coin_spend`                  | `item`: `'undo' \| 'add_bottle' \| 'refill'`; `amount`: integer >= 1                                               | Each time coins are actually spent                                                                                                                                |
| `setting_changed`             | `key`: `'sound' \| 'music' \| 'vibration'`; `value`: `'on' \| 'off'`                                               | Each switch press in a Settings panel (Home or game)                                                                                                              |
| screen view (`logScreenView`) | `screen_name` = `screen_class` = `'home' \| 'shop' \| 'leaderboard' \| 'game'`                                     | Each time the screen gains focus                                                                                                                                  |

## 4. Remote Config

- [ ] In Remote Config, create every parameter in the table below as type **Number**, with the same key and default value. Then publish the changes.
- [ ] Know when changes apply: on the first launch after the player's next successful fetch. Each launch uses the values fetched on an earlier launch, and release builds fetch at most every 12 hours (development builds every minute). A price never changes during a session.
- [ ] Know what happens to bad values: an out-of-range or non-numeric value is ignored, and that parameter uses its default (Metro shows warning R3 in a development build).

| Firebase key                  | `RemoteSettings` field     | Default (from `economy.ts`)       | Range (inclusive, whole numbers) |
| ----------------------------- | -------------------------- | --------------------------------- | -------------------------------- |
| `free_undos_per_attempt`      | `freeUndosPerAttempt`      | `FREE_UNDOS_PER_ATTEMPT` (3)      | 0-10                             |
| `undo_cost_coins`             | `undoCostCoins`            | `UNDO_COST_COINS` (10)            | 1-1000                           |
| `add_bottle_cost_coins`       | `addBottleCostCoins`       | `ADD_BOTTLE_COST_COINS` (100)     | 1-10000                          |
| `refill_lives_cost_coins`     | `refillLivesCostCoins`     | `REFILL_LIVES_COST_COINS` (150)   | 1-10000                          |
| `level_reward_easy`           | `levelRewardCoins.easy`    | `LEVEL_REWARD_COINS.easy` (10)    | 0-1000                           |
| `level_reward_medium`         | `levelRewardCoins.medium`  | `LEVEL_REWARD_COINS.medium` (15)  | 0-1000                           |
| `level_reward_hard`           | `levelRewardCoins.hard`    | `LEVEL_REWARD_COINS.hard` (25)    | 0-1000                           |
| `level_reward_pro`            | `levelRewardCoins.pro`     | `LEVEL_REWARD_COINS.pro` (40)     | 0-1000                           |
| `bonus_level_extra_coins`     | `bonusLevelExtraCoins`     | `BONUS_LEVEL_EXTRA_COINS` (10)    | 0-1000                           |
| `interstitial_every_n_levels` | `interstitialEveryNLevels` | `INTERSTITIAL_EVERY_N_LEVELS` (3) | 1-100                            |
| `first_interstitial_level`    | `firstInterstitialLevel`   | `FIRST_INTERSTITIAL_LEVEL` (6)    | 1-9999                           |
| `interstitial_min_seconds`    | `interstitialMinSeconds`   | `INTERSTITIAL_MIN_SECONDS` (180)  | 0-3600                           |
| `rewarded_coin_multiplier`    | `rewardedCoinMultiplier`   | `REWARDED_COIN_MULTIPLIER` (2)    | 1-10                             |

## 5. AdMob

- [ ] The AdMob feature fills in this section. The sample app ID in `app.config.ts` (`ca-app-pub-3940256099942544~3347511713`) must be replaced with the real AdMob app ID before release.

## 6. Google Play

- [ ] The Shop feature fills in this section.

## 7. Purchase checking on a server (plan feature 18, later)

- [ ] Write a Cloud Function (it needs the Blaze plan) that verifies each Google Play purchase with the Google Play Developer API (`purchases.products.get`). It uses a service account that has access in Play Console.
- [ ] Record entitlements (`no_ads`) and granted coins per purchase token in a Firestore collection that clients cannot write to, so each token grants once.
- [ ] Make the app's purchase flow call the function before granting anything (the Shop feature's `verifyPurchase` step).
- [ ] Later: handle refunds and revocations with the Voided Purchases API or real-time developer notifications.
- [ ] Keep the service-account key only in the Function's secret storage, never in the app, the repo or an `EXPO_PUBLIC_` variable.

## 8. Play data safety

- [ ] **Cloud save (Firestore):** declare game progress (levels, stars), coins, hearts, settings, the display name (a nickname: Personal info, Name) and the Firebase anonymous user ID (Device or other IDs).
  - Purpose: app functionality.
  - Collected and not shared; encrypted in transit.
  - Note the deletion-request decision from section 2.
- [ ] **Analytics:** declare:
  - App activity (the in-app events in section 3);
  - App info and performance;
  - Device or other IDs: the app instance ID, and the Advertising ID through the `com.google.android.gms.permission.AD_ID` permission (merged in by Firebase Analytics and AdMob).
  - Purpose: analytics.
  - Google acts as a service provider; check Google's Firebase data-disclosure guidance for Play.
- [ ] Declare Advertising ID use in Play Console's Advertising ID form.
