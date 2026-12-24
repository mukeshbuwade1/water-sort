# Firebase

How the game connects to Firebase, how to run it against local emulators, and what to do once the real Firebase project exists.

## 1. Overview

- Auth and Firestore use the Firebase JS SDK (the `firebase` package), which works in Expo Go and needs no native code or config plugin.
- Every player starts as an anonymous guest, with no sign-in at launch. The guest's uid is saved on the device, so it survives app restarts.
- On Android, a guest can link their progress to a Google account: from the SAVE YOUR PROGRESS pop-up between levels, or from the account options in Settings and Profile. Profile also has SIGN OUT and DELETE ACCOUNT. See section 10, "Google sign-in".
- The game never waits for Firebase. It works offline, and it works with no Firebase config at all: Firebase then stays off for the session and Metro shows one warning.
- The player document is backed up to Firestore for the signed-in player (guest or Google account). The backup runs in the background, never blocks the game and works offline; see section 7, "Cloud save".
- Code reads the auth state with `useAuthUser()`, or with `getAuthUserSnapshot()` and `subscribeAuthUser()`, from `@/firebase`. The status is one of:

| Status        | Meaning                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `signedOut`   | Nobody is signed in and no attempt is running: before sign-in starts, or while waiting to retry.                                          |
| `signingIn`   | Restoring the saved guest, or an anonymous sign-in request is in flight.                                                                  |
| `signedIn`    | A guest is signed in, and `uid` is set.                                                                                                   |
| `unavailable` | Firebase is off for this app session: no usable config, Firebase could not start, or a permanent auth error. The next launch tries again. |

Sign-in starts once the player data has loaded. After a network failure it retries in the background after 5 s, 10 s, 20 s and so on, up to every 5 minutes, and only while the app is in the foreground.

## 2. Environment variables

Copy `.env.example` to `.env.local` at the repo root and fill it in. Expo CLI loads `.env.local` when it starts Metro, and git ignores it (`.env*.local` in `.gitignore`).

```sh
cp .env.example .env.local
```

| Variable                                   | What it is for                                                                                                                         |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_FIREBASE_API_KEY`             | Web app config `apiKey`.                                                                                                               |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`         | Web app config `authDomain`.                                                                                                           |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID`          | Web app config `projectId`.                                                                                                            |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`      | Web app config `storageBucket`.                                                                                                        |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Web app config `messagingSenderId`.                                                                                                    |
| `EXPO_PUBLIC_FIREBASE_APP_ID`              | Web app config `appId`.                                                                                                                |
| `EXPO_PUBLIC_FIREBASE_EMULATOR`            | `1` (or `true`) uses the local emulators and the demo project `demo-water-sort`, ignoring the six keys above. Development builds only. |
| `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST`       | Where the emulators run, as a host name or IPv4 address with no scheme or port. Defaults to `127.0.0.1`.                               |

All six config keys must be set for Firebase to start. With none of them set, Metro shows "Firebase is not configured"; with some missing or invalid, it shows "Firebase config is incomplete" and names the keys. Values are trimmed, and each must be 1 to 256 printable ASCII characters with no spaces.

`EXPO_PUBLIC_` values are compiled into the app in plain text. They identify the Firebase project and are not secrets. Never put a service-account key, or any other secret, in an `EXPO_PUBLIC_` variable or in `.env.local`.

After editing `.env.local`, fully reload the app (press `r` in the Metro terminal). If the change does not apply, stop Metro and start it again with `--clear`:

```sh
npx expo start --go --port 8082 --clear
```

## 3. Running the emulators

Prerequisite: Java. Run from the repo root:

```sh
npx firebase-tools@14.27.0 emulators:start --only auth,firestore --project demo-water-sort
```

- firebase-tools 15 and later refuse to start the Firestore emulator on Java older than 21. With Java 17 installed, use 14.27.0 as above. It prints a Java deprecation warning, which is expected.
- Once JDK 21 or later is installed, `npx firebase-tools@latest emulators:start --only auth,firestore --project demo-water-sort` works too.
- The Emulator UI is at http://127.0.0.1:4000.
- Restarting the emulators without an import wipes their accounts, so the app then signs in a new guest with a new uid. That is expected.

Optional: keep emulator accounts across restarts. The folder must exist before the first run (it is gitignored), and the first run warns that there is nothing to import yet:

```sh
mkdir -p .firebase-emulator-data
npx firebase-tools@14.27.0 emulators:start --only auth,firestore --project demo-water-sort --import=.firebase-emulator-data --export-on-exit
```

## 4. Using them from the Android emulator

Forward the emulator ports and Metro from the Android emulator to the Mac:

```sh
adb reverse tcp:9099 tcp:9099
adb reverse tcp:8080 tcp:8080
adb reverse tcp:8082 tcp:8082
```

Then set this line in `.env.local` and restart Metro with `--clear`:

```ini
EXPO_PUBLIC_FIREBASE_EMULATOR=1
```

- A phone on USB: the same `adb reverse` commands work.
- A phone on Wi-Fi: set `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` to the Mac's LAN IP, and temporarily change the emulator `host` values in `firebase.json` to `0.0.0.0`. This exposes the emulators to everyone on the local network, so change them back afterwards.
- Emulator mode is ignored in release builds, so a stray `.env.local` can never point a release at the emulators.

## 5. Checking the guest account

Open the Authentication tab of the Emulator UI, or list the accounts from the terminal:

```sh
curl -s -X POST -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' -d '{}' http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-water-sort/accounts:query
```

Each app install should create exactly one account, and its `localId` should stay the same after the app restarts. The app never shows or logs the uid.

## 6. When the real project exists

1. In the Firebase console, add a Web app (Project settings, General, Your apps) and copy its config values into the six keys in `.env.local` (the template is `.env.example`).
2. Enable Authentication, then turn on the Anonymous provider (Authentication, Sign-in method).
3. Remove `EXPO_PUBLIC_FIREBASE_EMULATOR` from `.env.local`, or leave it empty.
4. Restart Metro with `--clear`.
5. For EAS builds, set the same `EXPO_PUBLIC_FIREBASE_*` variables as EAS environment variables (Expo dashboard, the project's Environment variables page; see https://docs.expo.dev/eas/environment-variables/). `.env.local` is gitignored, so it is not part of the build upload.
6. When you create the Firestore database in the console, choose **production mode** (locked). The local `firestore.rules` only applies to the emulators until it is deployed, so a database created in test mode would be open to anyone with the public API key. For `google-services.json` (the Android config that turns on Analytics and Remote Config), follow [docs/launch-todo.md](launch-todo.md), section 1; it is already gitignored.
7. Deploy the security rules right after creating the database. A production-mode database denies all reads and writes until then, so cloud save stays off (Metro shows warning C2, "Cloud save is not available for this Firebase project") and the game keeps saving on the device only. Deploying does not need Java. The repo has no `.firebaserc`, so name the project:

   ```sh
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project <your-project-id>
   ```

   Or run `npx firebase-tools use --add` once to pick the project, then `npx firebase-tools deploy --only firestore:rules`. Redeploy whenever `firestore.rules` changes.

## 7. Cloud save

The player document is backed up to Cloud Firestore for the signed-in guest. The player sees nothing new: no spinner, indicator or toast.

### The document

- Path: `users/{uid}`, where `uid` is the player's uid (a guest's, or a linked Google account's, which is the same uid).
- Fields: the 15 player document fields (`schemaVersion`, `displayName`, `coins`, `currentLevel`, `bestStars`, `lives`, `livesUpdatedAt`, `settings`, `noAds`, `piggyCoins`, `prompts`, `rewards`, `freeUndosUsed`, `createdAt`, `updatedAt`), plus `serverUpdatedAt`, a server timestamp.
- `prompts` (schema 2) holds the between-level pop-up counters: `wins`, `signInShown`, `signInLastLevel`, `rateShown`, `rateDueWin` and `rateDone`. A schema 1 cloud copy has none, and takes the local counters.
- `rewards` (schema 3) holds the reward progress: `dailyNextDay` (the next daily reward day to claim, 0 for Day 1 to 6 for Day 7), `dailyLastClaimDate` (the device-local date of the last claim as `YYYY-MM-DD`, or `null`), `winStreak`, `bestWinStreak` and `chestLevel` (the highest level whose level chest was paid, 0 for none). Schema 1 and 2 cloud copies have no `rewards`, and take the local values.
- The app writes the whole document each time.

### When it syncs

- Once per sign-in, it reads the cloud copy from the server (never from the cache), merges it with the local copy, and writes the result to both.
- After that, it writes 3 s after the last change, and at once when the app goes to the background.
- A document whose content has not changed since the last write is not written again.
- If the first read fails, it retries after 5 s, 10 s, 20 s, 40 s and then every 60 s, only while the app is in the foreground, and at once on returning to the foreground. Nothing is written to the cloud before that read succeeds.

### The merge

| Rule | Field                                                                          | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0   | (which copy is newer)                                                          | The copy with the later `updatedAt`; a tie goes to the local copy. An untouched local copy (never changed since it was created, as after a fresh install or a reset save) counts as older than a cloud copy that was changed. On an account switch the account's copy always counts as newer (M11).                                                                                                                                                                                                                                                                                                                   |
| M1   | `currentLevel`                                                                 | The higher of the two.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| M2   | `bestStars`                                                                    | Both maps together, with the higher stars for a level in both.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| M3   | `noAds`                                                                        | On if either copy has it on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| M4   | `coins`, `lives` and `livesUpdatedAt`, `settings`, `displayName`, `piggyCoins` | From the newer copy (but see M9 for `coins` on an account switch).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| M5   | `createdAt`                                                                    | The earlier of the two.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| M6   | `updatedAt`                                                                    | The later of the two.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| M7   | `schemaVersion`                                                                | The app's current version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| M8   | `prompts`                                                                      | From the newer copy, except `signInShown` and `rateShown` (the larger of the two) and `rateDone` (on if either copy has it), so a player who rated on one phone is not asked on another.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| M9   | `coins` on an account switch                                                   | Only when a Google sign-in switches this phone's guest to an existing account: the account's coins plus what the guest gained or spent since it started with 200 (kept between 0 and the cap). Nothing bought or earned on either side is lost, and signing out and in again adds nothing.                                                                                                                                                                                                                                                                                                                            |
| M10  | `rewards`                                                                      | The daily reward pair (`dailyNextDay` and `dailyLastClaimDate`, as one) and `winStreak` come from the newer copy; `bestWinStreak` and `chestLevel` take the larger value, so a level chest never pays twice.                                                                                                                                                                                                                                                                                                                                                                                                          |
| M11  | (which copy is newer) on an account switch                                     | Only when a Google sign-in switches this phone's guest to an existing account: the account's copy counts as newer, whichever was changed later, so the account's name, hearts, settings, pop-up counters, daily reward pair and win streak are kept. The guest was only this phone's stand-in, and it is nearly always changed within seconds of install (DAILY REWARD opens by itself on Home), so M0 would otherwise replace them with a fresh guest's. What the guest gained still counts: progress is the union (M1 to M3), its coins are added (M9), and the larger-of values in M8 and M10 look at both copies. |
| M12  | `freeUndosUsed`                                                                | The larger value, so restoring or switching an account never gives free undos back.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### Bad data and paused sync

- The cloud copy is untrusted. Invalid, missing or out-of-range cloud fields are ignored and the local values are kept (warning C4, "Cloud save data had invalid fields, which were ignored", which names the fields).
- A cloud copy with a newer `schemaVersion` comes from a newer version of the game: sync is paused for the session and nothing is read or written (warning C3).
- Cloud save is off for a session whose local save cannot be written (the stored document could not be read, or comes from a newer schema), so defaults in memory can never overwrite cloud progress.

### Offline

- Writes made while offline queue in the Firestore SDK while the app runs, and are sent when the connection returns.
- If the app is closed before they are sent, the next launch's sync sends the local progress.
- The Firestore cache is in memory only; nothing new is stored on the device.

### Guests, linking and switching

Cloud save follows the uid of the signed-in player.

- A guest who never signs in keeps the anonymous uid stored on the device. Clearing the app's data, reinstalling or moving to a new phone creates a new guest with a new uid, and the old progress stays in `users/{oldUid}`.
- **Linking:** a guest who signs in with a Google account no other user has keeps the same uid, so `users/{uid}` and cloud save carry on unchanged. After a reinstall or on a new phone, signing in with that Google account brings the progress back.
- **Switching:** when the Google account already belongs to another user (it was linked on another phone, or before a reinstall), the app signs in as that user instead. Cloud save is held during the link and starts over for the new uid: it reads that account's cloud copy, merges this phone's document into it with the rules above (M1 to M8 and M10, with M11 deciding which copy is newer and M9 for the coins), writes the result there and keeps syncing to it. The account's copy always counts as newer (M11), so the account's name, hearts, settings, daily reward track and win streak win even when the guest played or claimed a daily reward first; levels and stars the guest won are kept, and coins the guest earned or bought on this phone are added to the account's (M9). The abandoned anonymous user and its `users/{oldUid}` copy are left behind, as after a reinstall.

### Sign-out and account deletion

- **Hold:** while an account action runs, cloud save can be held: pending timers and a read in flight are cancelled, and nothing is read or written until it is released. Auth changes are still tracked.
- **Flush:** sign-out first sends the current document to the account and waits up to 15 s for the server to acknowledge it. Without that (offline, or cloud save not live), sign-out is refused with a message, so no progress is lost.
- **Sign-out:** after the flush, cloud save is held, Firebase signs out and the phone resets to a fresh guest. The release comes once the guest controller has dropped the old uid, so the reset document is never written to the account. A new anonymous guest is then created and synced.
- **Delete:** cloud save is held, `users/{uid}` is deleted (only its owner may), then the Auth user (re-authenticating with Google first when Firebase asks for a recent sign-in). Only then does the phone reset to a fresh guest. If anything fails or is cancelled, the hold is released with a rewrite, so this phone's document goes back to `users/{uid}` and nothing is lost. The one exception is a user delete that fails with a network error or a timeout, whose answer may have been lost after the delete went through: the app first asks the server whether the user still exists. If it is gone, the delete completes as normal; if it exists, the copy is rewritten; if the server cannot be reached, cloud save stays held for the rest of the session, so the document of a deleted account is never re-created (its ID token stays valid for up to an hour), and the next launch reads the cloud copy again.

### Checking it

Open the Firestore tab of the Emulator UI at http://127.0.0.1:4000/firestore, or use the terminal. List the documents:

```sh
curl -s -H 'Authorization: Bearer owner' 'http://127.0.0.1:8080/v1/projects/demo-water-sort/databases/(default)/documents/users'
```

Raise a level for testing (force-stop the app first, and put the guest's uid in place of `<uid>`):

```sh
curl -s -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' -d '{"fields":{"currentLevel":{"integerValue":"12"}}}' 'http://127.0.0.1:8080/v1/projects/demo-water-sort/databases/(default)/documents/users/<uid>?updateMask.fieldPaths=currentLevel'
```

The `owner` token bypasses the rules and works only on the emulator.

## 8. Security rules and rules tests

`firestore.rules` allows a signed-in player to get, create, update and delete only their own document, `users/{uid}`; the delete is for account deletion. Every write must be the whole document:

- the 12 player fields from schema 1 plus `serverUpdatedAt`, which must be the server's request time (`serverTimestamp()`), and `prompts`, `rewards` and `freeUndosUsed` as the only other keys;
- `prompts` must be present when `schemaVersion` is 2 or more, may be missing below 2 (so schema 1 builds can still write), and must be valid whenever it is present: a map of exactly six keys, with `wins` and `rateDueWin` 0 to 999999999, `signInShown` and `rateShown` 0 to 10, `signInLastLevel` 0 to 9999, and a bool `rateDone`;
- `rewards` must be present when `schemaVersion` is 3 or more, may be missing below 3 (so schema 1 and 2 builds can still write), and must be valid whenever it is present: a map of exactly five keys, with `dailyNextDay` 0 to 6, `winStreak` and `bestWinStreak` 0 to 999999999 with `bestWinStreak >= winStreak`, `chestLevel` 0 to 9999, and `dailyLastClaimDate` either `null` or a string matching `^[2-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$` (a `YYYY-MM-DD` date from 2000 on; the app also rejects impossible days such as 2027-02-29);
- `freeUndosUsed` must be present when `schemaVersion` is 4 or more, may be missing below 4 (so schema 1 to 3 builds can still write), and must be a whole number from 0 to 10 whenever it is present;
- whole numbers in the app's ranges: `coins` and `piggyCoins` 0 to 999999999, `currentLevel` 1 to 9999, `lives` 0 to 5, and times of at least 0;
- `bestStars` values of 1, 2 or 3 (at most 9999 entries), booleans for `noAds` and the three settings (and no other settings keys), and a `displayName` of 1 to 20 characters;
- `schemaVersion` must be a number, and an update may not lower it, so an older app cannot overwrite a newer app's document.

Everything else is denied: list queries on `users`, other users' documents, subcollections and every other path. The numbers must stay in step with `MAX_COINS`, `MAX_LEVEL`, `MAX_LIVES`, `DISPLAY_NAME_MAX_LENGTH`, `MAX_PROMPT_WINS`, `MAX_PROMPT_SHOWS`, `MAX_WIN_STREAK`, `DAILY_REWARD_DAYS` and `MAX_FREE_UNDOS` in `src/`, and the date regex with `LOCAL_DATE_PATTERN` (`src/utils/local-date.ts`); the rules tests import those constants and check the regex, so drift fails them.

> **Deploy order for player schema 4 (free undos per player).** As for schema 3 below: deploy the updated `firestore.rules` before any schema 4 build reaches players. The rules deployed now reject the `freeUndosUsed` key; the new rules still accept schema 1 to 3 documents.

> **Deploy order for player schema 3 (reward progress).** Deploy the updated `firestore.rules` (from the other Mac, the one with the Firebase CLI login) **before any schema 3 build reaches players, internal testing included.**
>
> - Why: the rules deployed now reject the `rewards` key. A schema 3 build's cloud writes would fail with `permission-denied`, cloud save would turn off for each session (warning C2), and sign-out would be refused because its flush cannot complete.
> - The new rules still accept schema 1 and 2 documents, so deploying them first is safe for the builds already out.
> - Once a schema 3 build has synced a player, older builds pause sync for that player (newer schema, warning C3).
>
> See `docs/launch-todo.md`, section 1.

The display-name rule uses the regex `^.{1,20}$` rather than `size()`: on Firestore, `size()` counts UTF-16 code units, so a valid name of 20 emoji would be rejected, while `.` counts code points, as the app does.

Run the rules tests with the emulators running (section 3):

```sh
pnpm test:rules
```

Or, when the emulators are not already running, in one shot:

```sh
npx firebase-tools@14.27.0 emulators:exec --only firestore --project demo-water-sort "pnpm test:rules"
```

- The tests use the project `demo-water-sort-rules`, so they never wipe the app's emulator data. The emulator then logs "Multiple projectIds are not recommended in single project mode" to `firestore-debug.log`; that is expected, and the rules still apply.
- They need Node 24.12 or later.
- `pnpm test` neither runs nor needs them.

## 9. Development build, Analytics and Remote Config

Firebase Analytics and Remote Config use React Native Firebase, which has native code, so they need the Android development build. Auth and Firestore stay on the JS SDK. Build and run it on the emulator (Metro on port 8082, since 8081 may be in use):

```sh
npx expo prebuild --platform android
npx expo run:android --port 8082
```

- The build works without `google-services.json`: `app.config.ts` adds the React Native Firebase config only when that file is at the repo root. Without it, analytics are off and the game uses its built-in settings. After adding or removing the file, run `npx expo prebuild --platform android --clean` and build again.
- Expo Go still runs the app (`npx expo start --go --port 8082`), with analytics off and the built-in settings. So do iOS and web.
- `src/analytics/` holds the typed `logEvent` and `logScreenView` API (events in [docs/launch-todo.md](launch-todo.md), section 3). It sends no display name, uid or free text.
- `src/remote-settings/` holds the prices, rewards, free undos and ad timings; the game reads them with `getRemoteSettings()`. The defaults are the constants in `src/constants/economy.ts`, and each console value must be a whole number in its range (keys and ranges in [docs/launch-todo.md](launch-todo.md), section 4).
- When a console change applies: each launch uses the values fetched and activated on an earlier launch, and fetches new ones in the background for the next launch. Release builds fetch at most every 12 hours, development builds every minute. The values never change during a session.
- Everything still to do in the consoles, Play Console and on a server is in [docs/launch-todo.md](launch-todo.md).

## 10. Google sign-in

Google sign-in is Android only. A Google ID token comes from Android Credential Manager (the Sign in with Google button flow), and the app signs in with it through the Firebase Auth JS SDK it already uses, so the uid and cloud save carry on.

- **The native part** is a small local Expo module, `modules/water-sort-google-sign-in` (Kotlin, Expo Modules API, no npm package). Expo autolinking finds it in `modules/`. It depends on `androidx.credentials:credentials` and `androidx.credentials:credentials-play-services-auth` 1.6.0, and `com.google.android.libraries.identity.googleid:googleid` 1.2.0 (1.2.1 is built with Kotlin 2.4, which this project's Kotlin 2.2 compiler cannot read). It returns only the ID token, and never logs.
- **It needs a development build** (section 9): `npx expo run:android --port 8082`. Expo Go, iOS and web run the game with sign-in shown as unavailable.
- **When sign-in is offered** (checked top to bottom): it is unavailable off Android (`unsupportedPlatform`), in Expo Go (`expoGo`), in a build without the module (`notInBuild`), without a well-formed `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (`noClientId`), and without `google-services.json` (`notConfigured`); these are decided once per launch, and Metro shows warning G1 with the reason. It is also unavailable while Firebase is off (`firebaseOff`) or the local save is off (`localSaveOff`). While the guest is not signed in to Firebase yet it shows as connecting ("Not connected yet"); otherwise it is available.
- **The pop-up** between levels (RATE WATER SORT; the SAVE YOUR PROGRESS pop-up was removed) is timed by Remote Config ([docs/launch-todo.md](launch-todo.md), section 4), and its counters live in the player document (`prompts`, M8). `signInShown` and `signInLastLevel` stay in the document, always unchanged, because `firestore.rules` requires exactly those six keys.
- **Setup** (the Google provider, the web client ID, SHA-1 fingerprints, rules and the deletion page) is in [docs/launch-todo.md](launch-todo.md), section 2. A fake but well-formed client ID in `.env.local` turns the button on for checking the error path; signing in then fails with a notice.

### Account emulator tests

`tests/account-emulator/` runs the real linking, switching, deletion and sign-out calls (`src/firebase/google-account.ts` and the cloud document functions) against the Auth and Firestore emulators, with fake, unsigned Google ID tokens. They use their own project id, `demo-water-sort-account`, load `firestore.rules` for it, and never clear `demo-water-sort`. `pnpm test` neither runs nor needs them. Run them in one shot (no emulators already running):

```sh
npx -y firebase-tools@14.27.0 emulators:exec --only auth,firestore --project demo-water-sort "pnpm jest --config jest.emulator.config.js --runInBand"
```

## 11. Troubleshooting

- **Metro shows "Firebase is not configured" or "Firebase config is incomplete".** The config is missing or partial. Check the six keys in `.env.local` (the warning names the bad ones), then restart Metro with `--clear`. The game keeps working offline in the meantime.
- **firebase-tools says the Firestore emulator needs Java 21.** That is firebase-tools 15 or later. Use `npx firebase-tools@14.27.0` as in section 3, or install JDK 21 or later.
- **Port 8080 or 9099 is already in use.** Find the process with `lsof -nP -iTCP:8080 -sTCP:LISTEN` (or `-iTCP:9099`) and stop it. The app expects these ports, so do not change them in `firebase.json` alone.
- **Metro shows "Guest sign-in is not available for this Firebase project".** The Anonymous provider is not enabled, or the API key is wrong. Fix it in the Firebase console or `.env.local`, then relaunch the app; it does not retry until the next launch.
- **Metro shows "Guest sign-in failed; retrying in the background".** A network failure, or the emulators are not running. The app keeps retrying while it is in the foreground; send it to the background and back to retry at once when a retry is due.
- **Metro shows "Cloud save could not reach the server; retrying in the background" (C1).** The emulators or the network are down. Cloud save keeps retrying while the app is in the foreground, and the game keeps saving on the device meanwhile.
- **Metro shows "Cloud save is not available for this Firebase project" (C2).** The rules are not deployed, or the Firestore database is missing in the real project. Create the database and deploy the rules (section 6), then relaunch the app; cloud save stays off until the next launch.
- **Metro shows "Cloud save data comes from a newer version of the game" (C3).** The cloud copy was written by a newer app version. Sync is paused for the session; update the app.
- **`pnpm test:rules` fails with "Could not reach the Firestore emulator".** Start the Firestore emulator first (section 3), or use the one-shot `emulators:exec` command in section 8.
- **Metro shows "Firebase Analytics, Remote Config and Crashlytics are off in this build" (N1).** Expected in Expo Go (`expoGo`), on iOS and web (`unsupportedPlatform`) and in a development build without `google-services.json` (`notConfigured`). `loadFailed` means React Native Firebase is missing from the installed build: rebuild it (section 9), uninstalling an older build first with `adb uninstall com.water.sort.game.puzzle`.
- **Metro shows "An analytics event could not be logged" (A1).** The Firebase SDK rejected an event or screen view (the detail names it). Analytics errors never reach the player; it is logged once per session.
- **Metro shows "Remote settings could not be read" (R1).** The activated values could not be loaded, so this session uses the built-in settings. The fetch still runs, so the next launch may have values.
- **Metro shows "Remote settings could not be fetched" (R2).** Offline, or Remote Config is not set up in the project. The next launch tries again; until then the last activated values (or the defaults) apply.
- **Metro shows "Google sign-in is off in this build" (G1).** The detail is the reason: `expoGo` (use the development build), `notInBuild` (rebuild it, section 9), `unsupportedPlatform` (iOS or web), `noClientId` (set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and restart Metro with `--clear`) or `notConfigured` (add `google-services.json` and rebuild).
- **Sign-in fails with `ERR_PROVIDER_CONFIG` or `ERR_GET_CREDENTIAL` (warning G2), or logcat shows `[28444] Developer console is not set up correctly`.** The app's SHA-1 fingerprint is not registered on the Firebase Android app, or the web client ID is wrong. Check both ([docs/launch-todo.md](launch-todo.md), section 2), then download `google-services.json` again and rebuild.
- **Sign-in fails with `auth/operation-not-allowed`.** The Google provider is off in Firebase Authentication; turn it on.
- **Metro shows "Remote settings had invalid values, which were ignored" (R3).** A console value is not a whole number in its range; the warning names the keys, and each uses its default. Fix the values in the console (ranges in [docs/launch-todo.md](launch-todo.md), section 4).
