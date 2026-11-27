# Firebase

How the game connects to Firebase, how to run it against local emulators, and what to do once the real Firebase project exists.

## 1. Overview

- Auth and Firestore use the Firebase JS SDK (the `firebase` package), which works in Expo Go and needs no native code or config plugin.
- Every player is signed in as an anonymous guest. The guest's uid is saved on the device, so it survives app restarts. There is no account UI.
- The game never waits for Firebase. It works offline, and it works with no Firebase config at all: Firebase then stays off for the session and Metro shows one warning.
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
6. When you create the Firestore database in the console, choose **production mode** (locked). The local `firestore.rules` only applies to the emulators until it is deployed (cloud save adds the deploy step), so a database created in test mode would be open to anyone with the public API key. `google-services.json` comes with the native analytics feature, and it is already gitignored.

## 7. Troubleshooting

- **Metro shows "Firebase is not configured" or "Firebase config is incomplete".** The config is missing or partial. Check the six keys in `.env.local` (the warning names the bad ones), then restart Metro with `--clear`. The game keeps working offline in the meantime.
- **firebase-tools says the Firestore emulator needs Java 21.** That is firebase-tools 15 or later. Use `npx firebase-tools@14.27.0` as in section 3, or install JDK 21 or later.
- **Port 8080 or 9099 is already in use.** Find the process with `lsof -nP -iTCP:8080 -sTCP:LISTEN` (or `-iTCP:9099`) and stop it. The app expects these ports, so do not change them in `firebase.json` alone.
- **Metro shows "Guest sign-in is not available for this Firebase project".** The Anonymous provider is not enabled, or the API key is wrong. Fix it in the Firebase console or `.env.local`, then relaunch the app; it does not retry until the next launch.
- **Metro shows "Guest sign-in failed; retrying in the background".** A network failure, or the emulators are not running. The app keeps retrying while it is in the foreground; send it to the background and back to retry at once when a retry is due.
