# Shared game kit

Water Sort is moving onto the house style shared by all the games. The kit lives in its own private
repository, [mukeshbuwade1/game-kit](https://github.com/mukeshbuwade1/game-kit), and is installed from
GitHub Packages as `@mukeshbuwade1/game-ui`.

## Installing it

The packages are private, so every install needs a GitHub token that can read packages. pnpm 12
reads registry tokens only from the user-level `~/.npmrc`, never from the project's `.npmrc`, so the
repository holds the registry address and each machine holds the token.

**On your Mac**, once:

1. Create a classic token on GitHub with only the `read:packages` scope, and export it as
   `GITHUB_TOKEN` in your shell profile.
2. Add this line to `~/.npmrc`. It names the variable, so the token itself never lands in a file:

   ```ini
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```

**EAS builds**: add the same token as an EAS environment variable named `GITHUB_TOKEN`, with secret
visibility, for every environment that builds. The `eas-build-pre-install` script in `package.json`
writes the `~/.npmrc` line on the build server before EAS installs dependencies.

**Pull request checks**: the workflow logs in with its own `GITHUB_TOKEN`. On GitHub, open each kit
package's settings (Packages → the package → Package settings → Manage Actions access) and add this
repository with **Read** access. Pull requests from forks still can't install the kit.

pnpm waits a day before installing a version that was just published. `pnpm-workspace.yaml` exempts
`@mukeshbuwade1/*`, so a new kit release installs at once.

## Updating it

```bash
npx expo install @mukeshbuwade1/game-ui@^0.2.0
```

The kit is below 1.0, so `^0.1.0` takes patch releases only: each minor release is a deliberate
upgrade. Read the kit's changelog first.

## What uses it so far

- The root layout mounts the kit's theme in Water Sort's colour, always in its dark scheme whatever
  the phone's setting (`src/kit/kit-providers.tsx`), so every card, popup and line of text suits the
  violet behind the app. It also mounts the kit's button sounds and haptics, which follow the
  player's Sound and Vibration settings. Water Sort keeps its own music, which
  pauses for ads, and its own board sounds and haptics.
- Rubik, the house font, loads with the game's fonts.
- **Violet screens**: Water Sort keeps its board's violet behind the whole app instead of the kit's
  plain canvas. `VioletScreen` (`src/kit/violet-screen.tsx`) is the kit's Screen on the violet
  gradient; Home, Shop (both the one opened from Home and the one over a level), Me and Settings use it, and the
  status bar is always light. The kit's theme can't take another canvas colour yet; once it can,
  this becomes the kit's Screen.
- There is no tab bar: Home is the root of one stack. The coin pill's + opens the Shop, and
  Settings' Profile row opens Me, each with a Back button.
- **Home** (`src/app/index.tsx`) follows the kit's home screen: Settings with the daily
  reward's gift button under it, and the hearts and coin pills on top; the game's logo and name with
  the win streak, the level card with progress to the next chest, and Play. The daily reward popup
  opens by itself on the first launch of each day (once level 1 is won), and on closing its gift
  flies into the button (`reward-fly-in.tsx`). Remove ads is in Settings. The hearts pill only shows the
  hearts (and the countdown while one is on its way); Play opens Out of hearts when none is left.
  Play is Water Sort's own `PlayButton` (`src/kit/play-button.tsx`): the kit Button's shape in gold,
  since the kit's Button comes only in the accent colour, which sits too close to the violet. Its
  pieces are in `src/components/home/`. It doesn't use the kit's `HomeScreen` itself, which has no place for
  hearts, the daily reward or the chest.
- **Popups**: the daily reward, Out of hearts and How to play use `KitPopup` from
  `src/kit/kit-popup.tsx`, the kit's Popup with a title and a close button. The game screen shows
  Out of hearts in `KitPanel`, the same card inside its own outcome layer.
- **Level complete** (`src/components/game/completed-overlay.tsx`) matches Word Search's win
  popup: a dark card whatever the phone's setting (`DarkKitTheme`), three glossy stars over gold
  rays (`src/kit/celebration-art.tsx`, the same art as Word Search's), the title and what the
  stars mean, chips for moves and helpers, the reward with the streak bonus and the level chest,
  and Home beside Next level, with the kit's confetti behind it. It doesn't use the kit's
  `LevelCompletePopup`, which looks plainer and can't show the streak bonus or the chest; this
  design should replace it in the kit.
- **Me** (`src/app/me.tsx`) replaces the Profile panel: the player card with name editing,
  the stats, and the account (Rate us, Sign out, Delete account, or Delete my data for a guest),
  with Back. Home's Me row opens it. Players are never asked to sign in (no sign-in card, row
  or between-level prompt): they stay guests.
- **Settings** (`src/app/settings.tsx`) replaces the Settings panel on Home and Me: Sound, Music
  and Vibration, the account rows, How to play (`how-to-play-panel.tsx`), help links, privacy
  options and the policy links. The game screen's Settings popup keeps only the three switches.
- **Shop** (`src/app/shop.tsx`, and `src/app/coin-shop.tsx` over a level) uses the kit's
  header with the coin pill, and its items are kit cards (`src/components/shop/`): Free coins, the
  store note, one row per coin pack with a pile of the kit's coins and the kit's Button for the
  price (Best value on the tinted card), No Ads, and Restore purchases as a ghost button. Its result
  notices use `KitPopup`. The kit's Button reads its label as its name, so a price button's "Buy
  500 coins for ₹99" is read as its hint until the kit's Button takes an accessibility label.
- **Game screen**: the top bar is Home, the level's name with its tags beside it, left-aligned
  (difficulty, and the countdown on timed levels; `header-tag.tsx`), and the coins. The win streak
  shows on Home only. Under the board, the helper bar
  (`helper-bar.tsx`) is icon-only: Settings, Reset, Undo, Hint and Add bottle, each paid helper with a
  corner badge (free undos left, a coin price, a play mark for an ad, or a tick once used). Below
  700 points of window height the bar and level 1's hint card shrink (`use-is-short-screen.ts`).
  Each player gets 3 free undos in total, across every level (a reset or a new level never gives
  them back); after them an undo costs 50 coins, and a player short of coins watches a rewarded ad
  instead. Add bottle is paid by a rewarded ad, every time. With none loaded, a panel asks the ad
  network for one and offers it once loaded. If the ad network has no ad and the phone is online,
  the bottle is free; offline, or with an ad blocker or private DNS, there is no bottle, and the
  panel says why, with Try again (`add-bottle-ad.ts`, `use-add-bottle-ad-panel.ts`).
  Hint (90 coins, or an ad when short of coins) outlines the next pour of a solution in gold,
  numbered 1 and 2, until the board changes; with no winning move it says so and charges nothing.
- **Game screen popups**: Reset level, Need coins and Add bottle's ad panel use `KitPopup`, and No moves left
  uses `KitPanel` in the outcome layer. Need coins starts loading a rewarded ad, shows it loading,
  and offers Watch ad once it is ready. Settings on the game screen is a short `KitPopup` with
  only the Sound, Music and Vibration switches from the Settings screen (the countdown holds while
  it is open). **Level failed** (`failed-overlay.tsx`) matches
  Level complete: the same dark card (`ResultCard` in `result-overlay-parts.tsx`, which both use),
  a broken heart, the title and reason, the heart it cost, the streak saver on a tinted card, and
  Home beside Try again. The between-level **Rate Water Sort** prompt
  uses `KitPopup` too.
- **Game screen bars**: the top bar (`src/components/play/level-header.tsx`) and the helper bar
  (`src/components/game/helper-bar.tsx`) use the kit on the board's violet. The top bar has Home, the level's name followed by
  chips for the difficulty and the countdown (`timer-chip.tsx`), and the coin pill. The
  helper bar's buttons show their icon, their name and what they cost now.
- **Teaching a new player**: until level 1 is won, level 1 shows a coach hint above the board (`first-level-hint.tsx`) that follows the player's taps, and the daily
  reward popup doesn't open by itself (its Home card still opens it). The rules are in
  `src/game-ui/first-level-hint.ts`. How to play stays in Settings for anyone who wants it.
- **Errors and the last level**: the root layout exports Expo Router's `ErrorBoundary`, which draws
  `ErrorFallback` (`src/components/error/`) when a screen throws while drawing: the violet
  background, a short apology and Try again. It is plain React Native, since it renders in place of
  the root layout, where the kit's theme and fonts may be missing. It reports the error to
  Crashlytics as a non-fatal (`reportError`, `src/native-firebase/report-error.ts`) and hides the
  splash screen. Winning level 9999 shows "You finished every level!" with a Request more levels
  button, which opens the website's feedback page, in place of the usual title.
- `src/kit/` holds Water Sort's own pieces in the house style.

The game screen's board (with its Add bottle slot) and loading error card, and the Sign out and
Delete confirmations on Me, still use Water Sort's own components; they move over one by one. Once they all have, remove the
candy components, Lilita One, the MaterialCommunityIcons font and `react-native/no-unused-styles`'s
file list in `eslint.config.js`.
