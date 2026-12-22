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

- The root layout mounts the kit's theme in Water Sort's colour, and its button sounds and haptics,
  which follow the player's Sound and Vibration settings. Water Sort keeps its own music, which
  pauses for ads, and its own board sounds and haptics.
- Rubik, the house font, loads with the game's fonts.
- The tab bar is the kit's, with Home, Shop and Me.
- **Home** (`src/app/(tabs)/index.tsx`) follows the kit's home screen: Settings and the hearts and
  coin pills on top, the game's logo and name with the win streak, a Daily reward card, the No Ads
  row, the level card with progress to the next chest, and Play. Its pieces are in
  `src/components/home/`. It doesn't use the kit's `HomeScreen` itself, which has no place for
  hearts, the daily reward or the chest.
- **Popups**: the daily reward and Hearts (with Out of hearts) use `KitPopup` from
  `src/kit/kit-popup.tsx`, the kit's Popup with a title and a close button. The game screen shows
  Out of hearts in `KitPanel`, the same card inside its own outcome layer.
- **Level complete** (`src/components/game/completed-overlay.tsx`) matches Word Search's win
  popup: a dark card whatever the phone's setting (`DarkKitTheme`), three glossy stars over gold
  rays (`src/kit/celebration-art.tsx`, the same art as Word Search's), the title and what the
  stars mean, chips for moves and helpers, the reward with the streak bonus and the level chest,
  and Home beside Next level, with the kit's confetti behind it. It doesn't use the kit's
  `LevelCompletePopup`, which looks plainer and can't show the streak bonus or the chest; this
  design should replace it in the kit.
- **Me** (`src/app/(tabs)/me.tsx`) replaces the Profile panel: the player card with name editing,
  the stats, and the account (sign-in card, Rate us, Sign out, Delete account, or Delete my data
  for a guest). The Me tab opens it.
- **Settings** (`src/app/settings.tsx`) replaces the Settings panel on Home and Me: Sound, Music
  and Vibration, the account rows, help links, privacy options and the policy links. The game
  screen keeps its Settings panel, with Home and Replay, until the game screen moves.
- **Shop** (`src/app/(tabs)/shop.tsx`, and `src/app/coin-shop.tsx` over a level) uses the kit's
  header with the coin pill, and its items are kit cards (`src/components/shop/`): Free coins, the
  store note, one row per coin pack with a pile of the kit's coins and the kit's Button for the
  price (Best value on the tinted card), No Ads, and Restore purchases as a ghost button. Its result
  notices use `KitPopup`. The kit's Button reads its label as its name, so a price button's "Buy
  500 coins for ₹99" is read as its hint until the kit's Button takes an accessibility label.
- **Game screen popups**: Reset level and Need coins use `KitPopup`, and No moves left uses
  `KitPanel` in the outcome layer, following the phone's light or dark mode. Settings on the game
  screen is a short `KitPopup`: the Sound, Music and Vibration switches from the Settings screen,
  Replay, Home, and All settings, which opens the Settings screen over the level (the countdown
  pauses while another screen covers the level). **Level failed** (`failed-overlay.tsx`) matches
  Level complete: the same dark card (`ResultCard` in `result-overlay-parts.tsx`, which both use),
  a broken heart, the title and reason, the heart it cost, the streak saver on a tinted card, and
  Home beside Try again. The between-level **Rate Water Sort** and **Save your progress** prompts
  use `KitPopup` too.
- `src/kit/` holds Water Sort's own pieces in the house style. Its `KitStatusBar` is the app's
  one status bar: a kit screen calls `useKitStatusBar`, and while one has focus the status bar
  suits the kit's light or dark theme.

The game screen's board, top bar and helper bar, and the Sign out and Delete confirmations on Me,
still use Water Sort's own components; they move over one by one. Once they all have, remove the
candy components, Lilita One, the MaterialCommunityIcons font and `react-native/no-unused-styles`'s
file list in `eslint.config.js`.
