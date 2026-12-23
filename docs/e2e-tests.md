# End-to-end tests

The end-to-end (E2E) tests drive the real Android app on an emulator with [Maestro](https://maestro.dev/),
the tool Expo recommends for E2E tests. They live in [`.maestro/`](../.maestro) and test a release build,
so the JavaScript bundle is inside the APK and no Metro server is needed.

## What the flows cover

Each flow in [`.maestro/flows/`](../.maestro/flows) starts from cleared app data, so it plays as a new
player (level 1, 5 hearts, 200 coins) and doesn't depend on the other flows. Every flow but
`daily-reward.yaml` begins by claiming day 1 of the daily reward from Home's card (a new player's
popup waits for the first win), so it plays with 220 coins.

| Flow                 | Checks                                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `home.yaml`          | Home for a new player: Play, hearts, coins, top bar, the daily reward button and the level card; no How to play card                               |
| `daily-reward.yaml`  | The daily reward stays shut for a new player, opens by itself after level 1 is won, Claim pays day 1, and a restart keeps it paid                  |
| `play-level-1.yaml`  | Level 1's coach hint, ten pours win it with 3 stars, 10 moves and 10 coins, Next level opens level 2, and progress survives a restart              |
| `level-helpers.yaml` | UNDO puts a pour back, RESET asks first (cancel, then confirm), ADD BOTTLE costs 100 coins once per attempt                                        |
| `settings.yaml`      | The Settings screen: How to play opens its steps; Sound, Music and Vibration switch off and stay off after a restart; the website links are listed |
| `profile.yaml`       | Me: a new player's stats with no sign-in card, a name that's too short, a saved new name, Back to Home, and the name after a restart               |
| `shop.yaml`          | The Shop's balance, four coin packs and RESTORE PURCHASES; no NO ADS card in a build without ads                                                   |
| `deep-links.yaml`    | `watersort://play/<level>` returns Home for a locked or malformed level and opens an unlocked one                                                  |

`home.yaml`, `daily-reward.yaml` and `play-level-1.yaml` are tagged `smoke`, for a quick check.

[`.maestro/subflows/`](../.maestro/subflows) holds steps the flows share (starting fresh, renaming,
solving level 1). Maestro runs only the flows that [`.maestro/config.yaml`](../.maestro/config.yaml)
lists, so the subflows never run on their own.

### The build the tests use

The E2E build skips `.env` files (`EXPO_NO_DOTENV=1`), so it has no Firebase or Mixpanel settings. The
game then runs offline: no anonymous accounts or analytics events reach the real Firebase project, and
nothing depends on the network. It has no ads (like the first release) and no Google sign-in.

### Winning level 1

Levels come from a fixed seed, so level 1 always deals the same board, and
[`solve-level-1.yaml`](../.maestro/subflows/solve-level-1.yaml) wins it with ten fixed pours. The unit
test [`__tests__/e2e/solve-level-1-flow-test.js`](../__tests__/e2e/solve-level-1-flow-test.js) replays
those taps against `generateLevel(1)` in `pnpm test`, so a change to the level generator fails there
first. To fix it, solve the new level 1 with `solve(generateLevel(1).bottles)` from `src/game` and
write its moves into the subflow (bottle numbers are 1-based on screen).

## Run them on your computer

You need the [Maestro CLI](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli), the
Android SDK and a running Android emulator (or one connected phone you don't mind wiping the game's data
on).

1. Build the release APK and install it on the emulator (the first build takes several minutes):

   ```bash
   pnpm e2e:build
   ```

   This replaces the development build on the emulator; `pnpm exec expo run:android` puts it back.

2. Run every flow:

   ```bash
   pnpm e2e
   ```

   Or one flow, or only the smoke flows:

   ```bash
   maestro test .maestro/flows/play-level-1.yaml
   ```

   ```bash
   maestro test .maestro --include-tags smoke
   ```

With more than one device connected, pick one with `maestro --device <serial> test .maestro` (serials
come from `adb devices`).

Rebuild with `pnpm e2e:build` after changing the app: the flows test the installed APK, not your
working tree.

## Run them on Expo Workflows

[`.eas/workflows/e2e-test-android.yml`](../.eas/workflows/e2e-test-android.yml) builds an APK with the
`e2e-test` profile in [`eas.json`](../eas.json) (no credentials and no `environment`, `.env` files
skipped) and runs `.maestro` on an Android emulator, with a screen recording. It has no trigger, so it
runs only when you start it:

```bash
npx eas-cli@latest workflow:run .eas/workflows/e2e-test-android.yml
```

Each run starts a cloud build and an emulator job, which count against the Expo plan. To run it on
every pull request instead, add an `on: pull_request` trigger and
[link the GitHub repository](https://docs.expo.dev/eas/workflows/get-started.md#automate-workflows-with-github-events)
to the project on expo.dev.

## Writing flows

- Find elements by what a screen reader hears: the `accessibilityLabel`s in `src/` ("220 coins",
  "Bottle 3: Blue, Red, Blue, Red", "Undo, 2 free left"), and the text of kit buttons, which is
  what they read ("Play", "Claim 20 coins"). They are already unit-tested strings, so the
  flows need no test IDs. `maestro hierarchy` prints what is on screen now.
- Maestro matches text without regard to case, and against the whole label. A screen title such as
  Settings also matches the Settings button, so wait for text only the screen shows ("Privacy
  policy", "Edit name"). Likewise Home's level card and a level's header both read "Level 1", and
  Home's Daily reward card shares the popup's title, so wait for the board ("Bottle 5: empty") or a
  popup's own text ("Claim 20 coins").
- Start each flow with `runFlow: ../subflows/launch-fresh.yaml`, which clears the data and claims
  day 1 of the daily reward. The popup opens by itself shortly after Home first shows each day, and
  while it is open Maestro can't see Home behind it; once claimed it stays shut, also after a
  restart.
- Don't tap text fields. The name field focuses itself; tapping it can make Gboard open its one-time
  "Try out your stylus" tour over the app (`edit-name.yaml` closes it if it shows).
- Don't tap anything that leaves the app or spends money: the website links, Rate us, Sign in with
  Google, Delete my data, coin packs, RESTORE PURCHASES.

Not covered yet: purchases, ads, Google sign-in and cloud save (they need store, ad network or Firebase test
setups), and losing a level (level 1 can't get stuck, and the early levels have no timer).
