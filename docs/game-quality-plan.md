# Game quality plan

Written 2026-12-24 against `feat/game-quality`, which is now merged into `main` (PR #5). Cut each feature's branch from `main`.

Goal: ship v1.0 to the closed test (12 testers, 14 days), then merge the work below into the closed-test track while the test runs. Each task is one commit: build it, test it on a device, commit it, then start the next one.

Tasks are listed in the order to build them. **Decision** marks a task that waits on an open question at the end of this file.

## Where the game stands

Checked against the code on 2026-12-24.

| Point from the brief                  | Status      | What exists, and what's missing                                                                                                                              |
| ------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Smooth tilt, stream, slosh            | Partial     | Lift, fly, a fixed 45° tilt, and levels that rise and fall. No stream or slosh, and the liquid tilts with the glass instead of staying level.                |
| Pitch rising with fill                | Missing     | One fixed pour clip. `playSound` has no rate or pitch.                                                                                                       |
| Haptic and cork on a completed bottle | Done        | `complete` haptic, a gold cap that springs in, and a sparkle.                                                                                                |
| Queue taps during a pour              | Missing     | `reduceTap` drops every tap while a pour is active (600 ms).                                                                                                 |
| Guaranteed solvable levels            | Done        | 9999 seeded levels, each checked by the solver before it is served. Tests cover levels 1–300. Difficulty is colour count only and stops rising at level 151. |
| Offline, no login                     | Done        | Nothing at startup waits on the network. Players are silent anonymous guests.                                                                                |
| Instant restart                       | Done        | Free Reset, which asks to confirm only when pours would be lost.                                                                                             |
| Save the board on app switch or kill  | Missing     | The board lives only in memory. A killed app reopens at Home and the level starts over.                                                                      |
| Colour Assist                         | Missing     | Screen-reader colour names only. `theme.ts` itself says a symbol per colour is needed.                                                                       |
| Undo                                  | Done        | 3 free per player for the whole game, then 50 coins, or an ad when the player is short of coins.                                                             |
| Add bottle                            | Partial     | One per level, kept through Reset, paid **only** with a rewarded ad.                                                                                         |
| Smart hint                            | Done        | Worked out from the current board. With no winning move it says "No hint" and charges nothing.                                                               |
| Skip level                            | Missing     |                                                                                                                                                              |
| Mystery, tall, locked, restricted     | Missing     | Standard rules only, always 4 high with 2 empty bottles.                                                                                                     |
| Hard milestones                       | Partial     | Every 10th level is a bonus level: one tier up and +10 coins, but only a small header tag marks it.                                                          |
| Daily challenge                       | Missing     |                                                                                                                                                              |
| Skins and themes                      | Missing     | One bottle and one violet background.                                                                                                                        |
| 7-day login reward                    | Done        | 20–150 coins; a missed day starts over at Day 1.                                                                                                             |
| Lucky spin                            | Missing     |                                                                                                                                                              |
| Star chest                            | Partial     | Level chests every 10 and 50 levels. Stars are stored but buy nothing.                                                                                       |
| Chapters and worlds                   | Missing     |                                                                                                                                                              |
| Paced interstitials                   | Done        | From level 6, every 2 levels, at least 90 s after any full-screen ad, rewarded ones included.                                                                |
| Banner padding                        | Done        | 16 pt above the banner, and the slot opens only once an ad has loaded.                                                                                       |
| Remove Ads and restore                | Done        | Keeps rewarded ads, and has a Restore button. Purchases are checked on the device only.                                                                      |
| Remote Config economy                 | Mostly done | 32 keys. Not remote: hint price, star thresholds, hearts, the difficulty curve.                                                                              |

## Features and tasks

### F0. Ads that don't annoy (before or early in the closed test)

Decided 2026-12-24: ads stay as built. Add bottle stays ad-only, and pacing stays at every 2 levels from level 6, at least 90 s apart. These tasks fix the moments where the current flow can still annoy a player. They are listed most important first.

- **T0.1 "No ad yet" and "Need coins" wait for the ad.** Today the No ad yet panel says "Try again in a moment" with only OK, and the player has to guess when to press Add bottle again. Undo and Hint hit the same dead end: once the free undos are used and the player is short of coins, they only pay by ad when one is already loaded, so with none ready the Need coins panel opens with only OK and nothing starts a load. Both panels should show that an ad is loading and turn into "Watch ad" the moment one is ready, and pressing Undo, Hint or Add bottle with no ad ready should start loading one. It should also start loading a rewarded ad as soon as the No moves panel opens. Done when: with no fill, Add bottle, Undo and Hint each show the loading state, and when an ad loads it can be watched without closing the panel.
- **T0.2 Banner never moves the board mid-level.** If the banner's first load fails, it retries after 30 s, 1, 2 and 5 minutes. When a retry succeeds during a level, the slot grows by 50 dp and the bottles jump up under the player's finger. On the game screen, open the slot only between levels (or on the next level). Done when: a banner that loads mid-level waits for the level to end, and Home still opens it at once.
- **T0.3 No interstitial after a level that had a rewarded ad.** Only the 90 s gap protects that level now. On a 3-minute Hard level where the player watched an Add bottle ad early, the interstitial still shows at the end. The brief says to skip it, so a rewarded ad during a level skips that level's interstitial and the count stays due. Done when: policy and controller tests cover it.
- **T0.4 An ad that opens late never covers the next level.** A full-screen ad that hasn't opened after 2 s counts as failed and the game moves on. If it opens after that, the interstitial lands on top of the next level. Keep the level complete card (with a small "loading" state) for up to about 5 s for interstitials. Log late opens so we can see how often it happens.
- **T0.5 A late reward is never silent.** A reward that arrives after its ad closed is granted with no coin sound or message, so it reads as "I watched and got nothing". Play the sound and announce it, and credit it only to the show it belongs to (today a later show can take it). Done when: `full-screen-slot` tests cover a reward after close and a reward after the next show starts.
- **T0.6 More room between the helpers and the banner.** Undo, Hint and Add bottle are the most-tapped buttons, and they sit 16 pt above the banner. Raise the gap to about 24–32 pt on the game screen to cut accidental ad taps, which also protect the ad account from invalid-click flags.
- **T0.7 Make the hint price remote.** Add `hint_cost_coins`, and update the docs table and the definitions test.
- **T0.8 Fix stale docs.** `prod-release-todo.md` says the rate pop-up comes after the 7th win (it is now the 5th). Tick the `launch-todo.md` steps that `prod-release-todo.md` records as done. Delete the unused `PANEL_SWAP_DELAY_MS`.

Already right, no change: interstitials show only on Next level after a win (never mid-level, after a fail, on Home or at launch). The rate pop-up never follows an interstitial. Watch ad · double is a secondary button under the main Next level button. Music and the level timer pause during ads. Rewards are granted only on the reward event, and helpers re-check the board first. No Ads keeps rewarded ads optional.

### F1. Save and resume a level in progress

- **T1.1 Save the board.** Save the session (bottles, history, undos, added bottles, attempt, time left) to AsyncStorage under its own key after each settled pour and when the app goes to the background. Clear it on a win, a fail or leaving to Home. Done when: reducer and storage tests pass and a broken save is ignored.
- **T1.2 Restore on launch.** Opening that level restores the saved board. Home's Play says "Continue". Done when: kill the app mid-level on a device, reopen it, and the board is as it was. This alone does not stop a player leaving a timed level without losing a heart: Home and Back cost nothing, and T1.1 clears the save, so the level starts over with a full timer. Settle that with open question 1 (charge a heart, ask first, or keep the save on Home).

### F2. Colour Assist

- **T2.1 One symbol per colour.** 12 simple, distinct symbols keyed by colour index in `theme.ts`, each with a light or dark ink that contrasts with its liquid. Done when: a test checks they are unique and match `LiquidColors` in count.
- **T2.2 Draw the symbols.** Draw a symbol in each liquid layer (`bottle-glass.tsx`), sized to the layer and above the pour animation. Done when: screenshots at 3 and 12 colours look right on a small phone.
- **T2.3 Settings switch.** A Colour Assist switch in Settings, saved in the player document (migration, cloud save fields, `firestore.rules`), off by default, and logged to analytics.

### F3. Tap responsiveness

- **T3.1 Select during a pour.** A tap during a pour selects a bottle instead of being dropped. A second tap is queued and runs when the bottles it uses are free. Done when: reducer tests cover tap, tap and tap during a pour.
- **T3.2 Several pours at once.** Lock bottles one by one instead of the whole board, so pours between different bottles run side by side. Pour into a bottle that is still filling waits. Done when: fast tapping on a device never drops a move or shows a wrong level.
- **T3.3 Undo during a pour.** Undo is dimmed while it can't run, or ends the pour and undoes it.

### F4. Pour feel

- **T4.1 Rendering spike.** Prototype liquid that stays level while the glass tilts, once with Skia (a new native dependency, so a new dev build) and once with an SVG clip. Pick one by look and frame rate on a low-end Android phone. Throwaway branch, nothing merged.
- **T4.2 Level liquid while tilting.** Build the chosen approach in `bottle-glass.tsx` and `bottle-button.tsx`.
- **T4.3 Pour stream.** A stream from the source lip to the target surface, timed to the transfer.
- **T4.4 Tilt and timing by amount.** Tilt further the less liquid is left, and lengthen the pour a little with the amount moved.
- **T4.5 Slosh.** A short surface wobble when a bottle is lifted and when liquid lands. Off under Reduce Motion.
- **T4.6 Rising pour sound.** Render 4 pour clips that rise in pitch (`scripts/generate-audio.mjs`) and pick one by how full the target ends up. This is more reliable than changing the playback rate.

### F5. Smarter helpers

- **T5.1 Spot a lost board early.** After each pour, run the solver in the background. When it proves the board can't be won (search finished, not budget used up), offer Undo, Add bottle or Reset before the player runs out of moves.
- **T5.2 Hint on a lost board.** Offer Undo or Add bottle instead of "No hint". Treat "budget used up" separately from "can't be won".
- **T5.3 Skip level (later, only if the data asks for it).** Not now: Reset is free, every level can be won from the start, and Hint works from the current board. After the closed test, check level fails and quits by level. If some levels show a clear drop-off, add a Skip that appears after 3 failed attempts on the same level. It would be paid with a rewarded ad, and it would earn no stars, chest progress or streak.

### F6. Level quality

- **T6.1 Check levels in bulk.** A script, run in CI, that builds levels 1–3000, checks each is solvable with a large budget, and records its solution length.
- **T6.2 Difficulty curve.** See open question 2. Among the candidate seeds, pick the one whose solution length fits each level's target, so difficulty keeps rising past level 151 and milestones are clearly harder.
- **T6.3 Milestone look.** A "Hard level" splash, a tinted board and the bigger reward shown before the level starts.

### F7. Daily challenge (v1.1)

- **T7.1 Daily puzzle.** A date-seeded puzzle on its own route, never timed.
- **T7.2 Calendar.** Completed days in the player document (cloud save and rules), and a month calendar.
- **T7.3 Rewards and entry point.** Daily coins, a monthly badge, a Home button with a "new" dot, and analytics.

### F8. Star chest (v1.1)

- **T8.1 Stars fill a chest.** Stars earned fill the existing level chest instead of a new, second chest, and it pays coins or a helper. Model and tests.
- **T8.2 Chest UI.** Chest progress on Home and the level complete card.

### F9. Skins and themes (v1.1)

- **T9.1 Ownership.** Owned and equipped skins in the player document (migration, cloud save, rules).
- **T9.2 Bottle shapes.** Make `bottle-geometry.ts` take a shape, and add 3 bottle skins. Art needed.
- **T9.3 Backgrounds.** 3 background themes.
- **T9.4 Collection screen.** Buy with coins, preview, equip.

### F10. New mechanics (v1.1–v1.2). Each one is its own feature, one at a time.

For each mechanic: engine rules and tests, generator and solver support, rendering, a first level that teaches it, and where it appears in the level curve.

- **F10a Mystery layers.** `?` layers that show their colour once uncovered.
- **F10b Tall tubes.** Levels with 5 or 6 layers per tube.
- **F10c Locked bottles.** A bottle opens once a given colour is completed.
- **F10d Colour-only cups.** Cups that take one colour.

### F11. Chapters (v1.2)

- **T11.1 Chapters by level range.** Background palette and music change every N levels (builds on T9.3). Needs more music tracks.

### F12. Remote Config gaps

- **T12.1 Remaining keys.** Star thresholds, hearts maximum and refill time, and the timed-level seconds per colour.

### Additions not in the brief

- **Localization.** Every string is hard-coded English. Translating the store listing and the app into Spanish, Portuguese, Hindi, Indonesian and Russian opens the largest casual-puzzle markets.
- **Server purchase check** (`launch-todo.md` §7). Purchases are only checked on the device today.

## Decisions

Decided 2026-12-24:

- **Ads:** keep them as built. Add bottle stays ad-only, and the ad experience is tightened by F0.
- **v1.0 ships with ads on** (Unity LevelPlay). The release checklist, the privacy page, the terms, the store description and the Play answers were switched to ads on (PR #8).
- **Free undos:** stay 3 per player for the whole game.
- **Lucky spin:** dropped.
- **Levels:** keep the 9999 generated levels and fix the difficulty curve (F6).
- **Skip level:** not now; decide after the closed test (T5.3).

Still open:

1. **Timers and hearts.** Hard and Pro levels have a countdown, and running out costs a heart. That pulls against a relaxing commute game that never dead-ends, and top water sort games are untimed. Keep the timers, limit them to milestone levels, or make them optional?
2. **When to retune levels (T6.2).** Do it once, during the closed test and before the production launch.
