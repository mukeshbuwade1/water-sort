# Firebase

How the game connects to Firebase, how to run it against local emulators, and what to do once the real Firebase project exists.

## 1. Overview

- Auth and Firestore use the Firebase JS SDK (the `firebase` package), which works in Expo Go and needs no native code or config plugin.
- Every player is signed in as an anonymous guest. The guest's uid is saved on the device, so it survives app restarts. There is no account UI.
- The game never waits for Firebase. It works offline, and it works with no Firebase config at all: Firebase then stays off for the session and Metro shows one warning.
- The player document is backed up to Firestore for the signed-in guest. The backup runs in the background, never blocks the game and works offline; see section 7, "Cloud save".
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

- Path: `users/{uid}`, where `uid` is the guest's anonymous uid.
- Fields: the 12 player document fields (`schemaVersion`, `displayName`, `coins`, `currentLevel`, `bestStars`, `lives`, `livesUpdatedAt`, `settings`, `noAds`, `piggyCoins`, `createdAt`, `updatedAt`), plus `serverUpdatedAt`, a server timestamp.
- The app writes the whole document each time.

### When it syncs

- Once per sign-in, it reads the cloud copy from the server (never from the cache), merges it with the local copy, and writes the result to both.
- After that, it writes 3 s after the last change, and at once when the app goes to the background.
- A document whose content has not changed since the last write is not written again.
- If the first read fails, it retries after 5 s, 10 s, 20 s, 40 s and then every 60 s, only while the app is in the foreground, and at once on returning to the foreground. Nothing is written to the cloud before that read succeeds.

### The merge

| Rule | Field                                                                          | Result                                                                                                                                                                                                                        |
| ---- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0   | (which copy is newer)                                                          | The copy with the later `updatedAt`; a tie goes to the local copy. An untouched local copy (never changed since it was created, as after a fresh install or a reset save) counts as older than a cloud copy that was changed. |
| M1   | `currentLevel`                                                                 | The higher of the two.                                                                                                                                                                                                        |
| M2   | `bestStars`                                                                    | Both maps together, with the higher stars for a level in both.                                                                                                                                                                |
| M3   | `noAds`                                                                        | On if either copy has it on.                                                                                                                                                                                                  |
| M4   | `coins`, `lives` and `livesUpdatedAt`, `settings`, `displayName`, `piggyCoins` | From the newer copy.                                                                                                                                                                                                          |
| M5   | `createdAt`                                                                    | The earlier of the two.                                                                                                                                                                                                       |
| M6   | `updatedAt`                                                                    | The later of the two.                                                                                                                                                                                                         |
| M7   | `schemaVersion`                                                                | The app's current version.                                                                                                                                                                                                    |

### Bad data and paused sync

- The cloud copy is untrusted. Invalid, missing or out-of-range cloud fields are ignored and the local values are kept (warning C4, "Cloud save data had invalid fields, which were ignored", which names the fields).
- A cloud copy with a newer `schemaVersion` comes from a newer version of the game: sync is paused for the session and nothing is read or written (warning C3).
- Cloud save is off for a session whose local save cannot be written (the stored document could not be read, or comes from a newer schema), so defaults in memory can never overwrite cloud progress.

### Offline

- Writes made while offline queue in the Firestore SDK while the app runs, and are sent when the connection returns.
- If the app is closed before they are sent, the next launch's sync sends the local progress.
- The Firestore cache is in memory only; nothing new is stored on the device.

### The guest limitation

Cloud save follows the anonymous uid stored on the device. Clearing the app's data, reinstalling or moving to a new phone creates a new guest with a new uid, and the old progress is not restored: it stays in `users/{oldUid}`. Restoring progress across installs needs account linking, which is not in this release.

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

`firestore.rules` allows a signed-in guest to get, create and update only their own document, `users/{uid}`. Every write must be the whole document:

- exactly the 12 player fields plus `serverUpdatedAt`, which must be the server's request time (`serverTimestamp()`);
- whole numbers in the app's ranges: `coins` and `piggyCoins` 0 to 999999999, `currentLevel` 1 to 9999, `lives` 0 to 5, and times of at least 0;
- `bestStars` values of 1, 2 or 3 (at most 9999 entries), booleans for `noAds` and the three settings (and no other settings keys), and a `displayName` of 1 to 20 characters;
- `schemaVersion` must be a number, and an update may not lower it, so an older app cannot overwrite a newer app's document.

Everything else is denied: deletes, list queries on `users`, other users' documents, subcollections and every other path. The numbers must stay in step with `MAX_COINS`, `MAX_LEVEL`, `MAX_LIVES` and `DISPLAY_NAME_MAX_LENGTH` in `src/`; the rules tests import those constants, so drift fails them.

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

## 10. Troubleshooting

- **Metro shows "Firebase is not configured" or "Firebase config is incomplete".** The config is missing or partial. Check the six keys in `.env.local` (the warning names the bad ones), then restart Metro with `--clear`. The game keeps working offline in the meantime.
- **firebase-tools says the Firestore emulator needs Java 21.** That is firebase-tools 15 or later. Use `npx firebase-tools@14.27.0` as in section 3, or install JDK 21 or later.
- **Port 8080 or 9099 is already in use.** Find the process with `lsof -nP -iTCP:8080 -sTCP:LISTEN` (or `-iTCP:9099`) and stop it. The app expects these ports, so do not change them in `firebase.json` alone.
- **Metro shows "Guest sign-in is not available for this Firebase project".** The Anonymous provider is not enabled, or the API key is wrong. Fix it in the Firebase console or `.env.local`, then relaunch the app; it does not retry until the next launch.
- **Metro shows "Guest sign-in failed; retrying in the background".** A network failure, or the emulators are not running. The app keeps retrying while it is in the foreground; send it to the background and back to retry at once when a retry is due.
- **Metro shows "Cloud save could not reach the server; retrying in the background" (C1).** The emulators or the network are down. Cloud save keeps retrying while the app is in the foreground, and the game keeps saving on the device meanwhile.
- **Metro shows "Cloud save is not available for this Firebase project" (C2).** The rules are not deployed, or the Firestore database is missing in the real project. Create the database and deploy the rules (section 6), then relaunch the app; cloud save stays off until the next launch.
- **Metro shows "Cloud save data comes from a newer version of the game" (C3).** The cloud copy was written by a newer app version. Sync is paused for the session; update the app.
- **`pnpm test:rules` fails with "Could not reach the Firestore emulator".** Start the Firestore emulator first (section 3), or use the one-shot `emulators:exec` command in section 8.
- **Metro shows "Firebase Analytics and Remote Config are off in this build" (N1).** Expected in Expo Go (`expoGo`), on iOS and web (`unsupportedPlatform`) and in a development build without `google-services.json` (`notConfigured`). `loadFailed` means React Native Firebase is missing from the installed build: rebuild it (section 9), uninstalling an older build first with `adb uninstall com.water.sort.puzzle.game`.
- **Metro shows "An analytics event could not be logged" (A1).** The Firebase SDK rejected an event or screen view (the detail names it). Analytics errors never reach the player; it is logged once per session.
- **Metro shows "Remote settings could not be read" (R1).** The activated values could not be loaded, so this session uses the built-in settings. The fetch still runs, so the next launch may have values.
- **Metro shows "Remote settings could not be fetched" (R2).** Offline, or Remote Config is not set up in the project. The next launch tries again; until then the last activated values (or the defaults) apply.
- **Metro shows "Remote settings had invalid values, which were ignored" (R3).** A console value is not a whole number in its range; the warning names the keys, and each uses its default. Fix the values in the console (ranges in [docs/launch-todo.md](launch-todo.md), section 4).
