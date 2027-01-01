# Ads playbook

How ads work in Water Sort, and how to add them to another Expo (Android) app. Written
2026-12-27. Dashboards and SDKs change, so check the vendor's current docs when something differs.

Water Sort's own status and open items are in [prod-release-todo.md](prod-release-todo.md). This
file is the reusable part.

## 1. The stack

| Piece         | What we use                                                      |
| ------------- | ---------------------------------------------------------------- |
| Mediation     | Unity LevelPlay (`unity-levelplay-mediation`)                    |
| Networks      | Unity Ads, ironSource and Google AdMob, all bidding              |
| Consent form  | Google UMP, from `react-native-google-mobile-ads` (consent only) |
| Offline check | `expo-network`                                                   |
| Native setup  | `plugins/with-levelplay.js` and `app.config.ts`                  |

LevelPlay was chosen because AdMob had not approved the account. AdMob was approved on 2027-01-01
and joined LevelPlay as a third network, through Google bidding.

**Google's two SDKs.** LevelPlay's AdMob adapter (5.10.0 and later) uses Google's Next Gen Mobile
Ads SDK (`ads-mobile-sdk`), which must not sit beside the classic one (`play-services-ads`). So
`react-native-google-mobile-ads` runs its Next Gen backend (`androidSdk: 'nextgen'` in
`app.config.ts`) and `plugins/with-levelplay.js` excludes the classic modules. The app uses that
package only for the consent form (UMP), which is the same on both.

Native modules need a development or preview build: Expo Go shows no ads.

## 2. Ad formats and rules

| Format       | Where                                | Rules                                                                                     |
| ------------ | ------------------------------------ | ----------------------------------------------------------------------------------------- |
| Banner       | Under every screen                   | Opens only between levels, so the board never moves. Retries after 30 s, 1, 2, then 5 min |
| Interstitial | Between levels                       | From level 6, every 2 won levels, at least 90 s apart, none after a rewarded ad           |
| Rewarded     | Add bottle, coins and similar offers | Player chooses; the reward comes only from the reward event                               |

The interstitial numbers are Remote Config values, so they change without a new build.

**An earned interstitial stays due until one opens.** The level counts when it is won, the pacing is
saved on the device, and Next level, the result's Home button and Play all show a due ad. Right
after the app opens the ad may still be loading, so Play waits up to 3 seconds for it, showing
"Loading ad". Never show
one as the app opens or closes, or in the middle of a level.

**Rewarded offer with no ad** (Add bottle):

| Situation                                         | What the player gets       |
| ------------------------------------------------- | -------------------------- |
| Ad network has no ad, phone online, ads reachable | The reward, free           |
| Ad servers blocked (ad blocker, private DNS)      | Nothing, and how to fix it |
| Offline                                           | Nothing, "You're offline"  |
| No answer within 10 s                             | Nothing, and Try again     |

A filtering DNS makes LevelPlay report "no ad" while the internet works, so "no ad" alone must not
be trusted: the app first checks that an ad server answers (`isAdServerReachable`, `src/ads/internet.ts`).

## 3. Code map

| File                                     | Job                                                      |
| ---------------------------------------- | -------------------------------------------------------- |
| `src/ads/ads.ts`, `index.ts`             | The app's only entry to ads                              |
| `src/ads/ads-controller.ts`              | All ads logic, without React or SDKs, so tests use fakes |
| `src/ads/load-mobile-ads.android.ts`     | The only file that touches the SDKs; maps error codes    |
| `src/ads/interstitial-policy.ts`         | Pacing rules                                             |
| `src/ads/pacing-storage.ts`              | Saves pacing on the device                               |
| `src/ads/full-screen-slot.ts`            | One load and show cycle, open timeout, late rewards      |
| `src/ads/banner-slot-hold.ts`            | Keeps the banner from moving the screen during play      |
| `src/ads/consent.ts`                     | Consent, with the saved answer as fallback               |
| `src/game-ui/use-add-bottle-ad-panel.ts` | The loading, offline and blocked popup                   |

To reuse: copy `src/ads/` and its tests, the config plugin, and the ads parts of `app.config.ts`.
Replace the game-specific pieces (`countCompletedLevel`, the breaks, the offers).

## 4. Build settings

Set these in EAS for `preview` and `production` (and `.env.local` for development):

- `EXPO_PUBLIC_ADS_ENABLED=true`
- `EXPO_PUBLIC_LEVELPLAY_APP_KEY`
- `EXPO_PUBLIC_LEVELPLAY_BANNER_ID`, `_INTERSTITIAL_ID`, `_REWARDED_ID`
- `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` (the consent form is looked up by this)

Turning ads on or off is a native change (it adds or blocks the Advertising ID permission), so it
needs a new build, not an over-the-air update.

## 5. New app checklist

**LevelPlay** (platform.ironsrc.com)

1. Add the Android app with its package name; copy the app key.
2. Create one ad unit each for banner, interstitial and rewarded.
3. Set up Unity Ads and ironSource under Networks, and give each format an instance.
4. Check that both instances are in the mediation group of each ad unit.
5. Add your phone under Test devices (by advertising ID) before opening the app.
6. Fill in payment preferences and company info.

**Unity** (cloud.unity.com, Monetization)

1. Ad controls, Age Settings: set the limit for your audience. Water Sort uses **Do not show ads
   rated 13+** (the default is "Show all ads", and a card game ad appeared with it).
2. Ad Review and Advertiser Blocking: block single ads, store IDs or domains. These cover Unity Ads
   only; check ironSource's controls separately.
3. Add a payout profile.

**AdMob**

1. Add the app, then in Privacy and messaging publish a GDPR message that lists Unity Ads and
   ironSource as partners. Without it no form shows and ads still load, including in the EEA and UK.
2. Put the real app ID in EAS. The fallback is Google's sample ID.
3. To serve AdMob through LevelPlay: create one ad unit per format (banner, interstitial,
   rewarded) with **Partner bidding** ticked. It can't be changed later, and it hides the other
   settings. In LevelPlay, Setup, Networks, Google AdMob, link the account with **Log in with
   Google** (or OAuth client keys), then add a Google bidder instance per format with the AdMob app
   ID and ad unit ID. Add `admob-adapter` to `plugins/with-levelplay.js` and rebuild.
4. Until the app is public on Play and linked in AdMob (Apps, Add store), AdMob shows "Limited ad
   serving".
5. Add Google's line to `app-ads.txt` (AdMob, Apps, app-ads.txt, How to set up).

Water Sort's AdMob app ID is `ca-app-pub-4656856551599339~9079274353`. Its bidding ad units
(created 2027-01-01) are banner `/4904238938`, interstitial `/7586242591` and rewarded
`/5834177226`, each after `ca-app-pub-4656856551599339`. In LevelPlay they are the Google bidder
instances "AdMob Banner / Interstitial / Rewarded bidding" in each ad unit's All Countries group.
Bidder auto-setup is off, so LevelPlay doesn't create duplicate apps or units in AdMob.

**Play Console**

- Ads: "Yes, my app contains ads".
- Advertising ID: "Yes", for advertising and analytics.
- Data safety: add what the ad SDKs collect (launch-todo section 5 step 9).
- Countries: leave out the EEA, UK and Switzerland until the GDPR message is published.

**Website**

- Privacy policy names the ad SDKs, the Advertising ID and the consent form.
- `app-ads.txt` at the root of the developer website in the Play listing. Once the file exists,
  list every network in it: buyers treat a seller that isn't listed as unauthorized, while a
  missing file allows everyone. The lines come from the AdMob app's app-ads.txt page, the Unity
  dashboard (Monetization, Settings, Organization, App-ads.txt, Show full list) and Unity's
  ironSource page (docs.unity.com, ironSource Exchange, App-Ads.txt, with the publisher ID from
  LevelPlay, Account, API). Add an `OWNERDOMAIN=` line with the website's domain, and recopy the
  lists now and then, since the networks add resellers.

## 6. Testing on a phone

Install a `preview` build, then watch the log over USB:

```bash
adb logcat | grep -E "ReactNativeJS|LevelPlaySDK|UnityAds"
```

- In LevelPlay's Test devices, choose a network and press **Test ads**. Press **Reset** afterwards.
- **Do not trust test mode to cover every format.** A real interstitial appeared with it on. Never
  tap an ad on your own phone.
- A Play internal testing install has a different signing key: uninstall it before the preview APK.
- Check the package name before opening or reading an app (`adb shell pm list packages`); other
  games have similar names.

Cases to run:

- [ ] Banner shows on Home and does not move the board during a level.
- [ ] Interstitial after the first eligible level, via Next level, via Home, and via Play after
      force-closing on the result.
- [ ] Rewarded ad gives the reward once.
- [ ] Airplane mode: "You're offline", no endless spinner.
- [ ] Private DNS `dns.adguard.com`: no reward, "Can't load an ad".
- [ ] Fresh install in an EEA debug geography: the consent form shows.

## 7. Problems we hit

| Symptom                                | Cause and fix                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------ |
| No banner, log says `no-fill`          | No network had an ad. Check instances and mediation first, then use test ads. New apps fill less |
| Banner takes about 25 s                | The first Unity banner can time out and a second one display                                     |
| Free bottle with AdGuard DNS           | Blocked ads looked like "no ad". Probe an ad server first                                        |
| Popup stuck on "Getting an ad" offline | LevelPlay may never answer. Time limit and offline check                                         |
| Interstitial skipped with Home         | It was only asked for on Next level. Keep it due                                                 |
| No ads and no consent form             | Sample AdMob app ID, or no published message                                                     |
