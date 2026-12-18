# Website: help, legal and account pages

Plain HTML pages in `web/`, served by Firebase Hosting from the same Firebase project as the game
(`water-sort-517af`). No build step: Firebase Hosting serves the folder as it is.

| Page                 | URL               | What it does                                                                    |
| -------------------- | ----------------- | ------------------------------------------------------------------------------- |
| Help                 | `/`               | Links to everything below                                                       |
| Feedback             | `/feedback`       | Rating, topic, message, optional email; optional Google sign-in                 |
| Report a bug         | `/report-bug`     | Area, description, optional screenshot, optional email; optional Google sign-in |
| Privacy policy       | `/privacy`        | Written from what the code does (see "Before going live")                       |
| Terms and conditions | `/terms`          |                                                                                 |
| Delete account       | `/delete-account` | Google-linked players delete straight away; guests send a request               |

Every page has the same menu and footer, so you can get from any page to any other. Live URLs are
`https://water-sort-517af.web.app/<page>` (and the same on `water-sort-517af.firebaseapp.com`).

## Files

- `web/*.html`: the pages. Header, menu and footer are repeated in each file (no build step).
- `web/assets/css/site.css`: styles, using the game's colours (`GameColors` in `src/constants/theme.ts`).
- `web/assets/js/`: plain ES modules. `config.js` (limits, categories, App Check key), `firebase.js`
  (loads the Firebase SDK from Google's CDN and the project config from `/__/firebase/init.json`),
  `metadata.js` (details from the app link), `validate.js`, `image.js` (shrinks screenshots),
  `reports.js` (sends reports and deletion requests), `deletion.js` (deletes an account), `ui.js`,
  `account-box.js`, `screenshot-field.js`, and `pages/` (one script per page type).
- `web/assets/fonts/`: Lilita One (SIL Open Font License, `OFL.txt`), served from the site itself.
- `firestore.rules`: the "Website" section near the end.
- `firebase.json`: the `hosting` section (clean URLs, security headers, caching) and the Hosting emulator on port 5002.
- Tests: `__tests__/web/` (page logic, `pnpm test`) and `tests/firestore-rules/web-forms-test.ts` (rules, `pnpm test:rules`).

## How the forms work

- Nothing is read from Firestore by the website except the visitor's own data during account deletion.
- Before sending, a visitor is signed in anonymously in the background (or with Google if they chose
  to). Each send is one batch that also writes `rateLimits/{uid}`; the rules allow **one send per
  minute per account**. The stamp can only be deleted once its minute is over, so deleting it can't
  skip the wait; an account deleted within a minute of a send leaves its stamp (only a time, under a
  deleted ID).
- Collections: `reports` (feedback and bug reports, field `type`), `reportScreenshots` (same ID as
  the report; the image is base64 WebP or JPEG, at most 700,000 characters), `deletionRequests`,
  `rateLimits`, and `deletedAccounts` (written by account deletion, see below).
- A hidden "website" field catches simple bots: if it is filled in, the page pretends to send and sends nothing.
- With Google sign-in, `playerId` is the verified account ID (`playerIdVerified: true`). Without it,
  `playerId` is whatever the app put in the link (unverified), so anyone can craft it. The rules
  therefore let an account list and delete only the reports it **sent** (`uid`), never the ones that
  merely name it as the player. Deleting an account (in the app or on the delete page) removes the
  reports it sent, then writes `deletedAccounts/{uid}` (only `deletedAt`); reports another account
  sent naming it are removed by hand from that list (below). The privacy policy promises this within
  30 days.

## Linking from the app

Open the pages with `expo-web-browser` (`openBrowserAsync`). Put the details after `#`, not `?`: the
part after `#` is never sent to the server, and the page removes it from the address bar after
reading it. The details are kept for that browser tab, so they survive moving between pages.

```text
https://water-sort-517af.web.app/report-bug#appVersion=1.0.0&build=7&os=android&osVersion=15&device=Pixel%208&network=wifi&locale=en-IN&level=12&screen=settings&pid=<firebase uid>
```

- Allowed keys: `pid`, `appVersion`, `build`, `os`, `osVersion`, `device`, `network`, `locale`,
  `level`, `screen`. Anything else is dropped. URL-encode values; each is cut to 100 characters.
- Open `/delete-account#pid=<uid>` from the game so guests get their player ID filled in. The game
  never shows the player ID, so without this link guests can only email you.
- Settings and Profile link to the feedback, bug report, privacy and terms pages, and Profile adds
  "Delete my data" (with the player ID) for guests (`src/website`, `src/components/website`).

## Preview locally

```bash
npx firebase-tools@14.27.0 emulators:start --only auth,firestore,hosting --project demo-water-sort
```

Then open <http://127.0.0.1:5002>. On `localhost`/`127.0.0.1` the pages talk to the Auth and Firestore
emulators, and Google sign-in shows the emulator's fake account picker. Read what was sent in the
Emulator UI at <http://127.0.0.1:4000/firestore>.

## Before going live

1. **Publisher details** (done 2026-12-01): publisher Mukesh Buwade, contact
   mukeshbuwade2017@gmail.com, laws of India. Keep the publisher name the same as the developer
   name on the Play listing (Google asks the deletion page to show it).
2. **Review the privacy policy and terms**, ideally with a lawyer. Check especially:
   - the retention periods in section 8 of the privacy policy (24 months for unused guest saves and
     for reports, 14 months for analytics: set Google Analytics data retention to match, 12 months
     for deletion requests);
   - the analytics consent question in `docs/launch-todo.md` (Analytics consent mode is still
     "granted" by default for everyone).
3. **Register a Web app** in the Firebase console (Project settings → Your apps → Add app → Web).
   `/__/firebase/init.json` serves its config to the pages; without it they can't connect. The same
   config goes in the app's `.env.local`.
4. **Sign-in providers:** Authentication → Sign-in method → Anonymous and Google enabled (the game
   uses both already).
5. **Google sign-in on the site's own domain.** The pages sign in through
   `https://water-sort-517af.web.app/__/auth/handler`, so Google sign-in keeps working in browsers
   that block cross-site storage. In Google Cloud console → APIs & Services → Credentials → the OAuth
   client "Web client (auto created by Google Service)":
   - Authorized JavaScript origins: add `https://water-sort-517af.web.app`
   - Authorized redirect URIs: add `https://water-sort-517af.web.app/__/auth/handler`

   Also check Authentication → Settings → Authorized domains lists `water-sort-517af.web.app`.

6. **Rules order.** The rules on this branch don't include the `prompts` field from the
   google-sign-in-prompts branch. Merge both branches before deploying `firestore.rules`, or game
   saves with `prompts` will be rejected.

## Deploy

```bash
npx firebase-tools@14.27.0 login
```

```bash
npx firebase-tools@14.27.0 deploy --only hosting --project water-sort-517af
```

```bash
npx firebase-tools@14.27.0 deploy --only firestore:rules --project water-sort-517af
```

Then try it on the live site: send feedback, send a bug report with a screenshot, and delete a test
account that was linked to Google in the game. In Play Console, enter
`https://water-sort-517af.web.app/privacy` as the privacy policy URL and
`https://water-sort-517af.web.app/delete-account` as the account deletion URL.

Caching: HTML, JS and CSS are revalidated on every visit (`no-cache` with ETags), so a deploy takes
effect at once and old and new scripts never mix. Images and fonts are cached for a day.

## Turn on App Check (free, later)

reCAPTCHA Enterprise gives 10,000 free checks a month; the pages only load it on the feedback, bug
and delete pages.

1. Google Cloud console → Security → reCAPTCHA → Create key: type Website, domains
   `water-sort-517af.web.app` and `water-sort-517af.firebaseapp.com`, no checkbox challenge. Never
   add `localhost` to this key.
2. Firebase console → App Check → Apps → the web app → reCAPTCHA Enterprise → paste the key.
3. Put the key in `APP_CHECK_SITE_KEY` in `web/assets/js/config.js` and deploy hosting.
4. Watch App Check → APIs → Cloud Firestore metrics. **Do not enforce Firestore yet:** enforcement
   applies to the whole database, so the Android app must send App Check tokens (Play Integrity)
   first, or cloud save stops working. Add App Check to the app before the first release, then enforce.

For local testing with a key set, the page prints a debug token in the browser console; register it
under App Check → Apps → Manage debug tokens.

## Handling reports and deletion requests

- **Reports:** Firestore console → `reports`. A screenshot is in `reportScreenshots/<same id>`: copy
  `data`, then open `data:<mimeType>;base64,<data>` in a browser tab to see it.
- **Guest deletion requests** (`deletionRequests`, promised within 30 days). The request is not
  proof that the sender owns the player ID (anyone who has the ID can send one), so check first:
  1. Authentication → Users → search the UID `<playerId>`. Go on only if its provider is
     **Anonymous**. If it is linked to Google, don't delete anything: reply that the owner can delete
     it themselves on the delete page or in the app (Profile → Delete account) after signing in.
  2. If the request has an email address, reply to it and wait for a confirmation before deleting.
     Without one, go ahead: a player ID is a long random string that only shows up in the player's
     own game and links.
  3. Delete the document `users/<playerId>` in Firestore, then the Auth user.
  4. Delete any `reports` and `reportScreenshots` whose `playerId` is that ID, then the request
     document. Rate-limit stamps are kept under the website session's own ID, not the player ID:
     delete `rateLimits/<uid>` for the request's `uid` (and each deleted report's `uid`) if it exists.
- **Deleted accounts** (`deletedAccounts`, promised within 30 days of `deletedAt`). Each document ID
  is a deleted account's player ID; the account already removed the reports it sent itself.
  1. Authentication → Users → search the UID. If the user still exists, the deletion didn't finish:
     delete only the `deletedAccounts` document.
  2. Otherwise delete every `reports` document whose `playerId` is that ID, with its
     `reportScreenshots/<same id>`, then the `deletedAccounts` document.
- Nothing is deleted automatically yet; remove old reports and requests by hand to match the
  privacy policy's retention periods. Always delete a report together with its
  `reportScreenshots/<same id>`: the app's account deletion removes a report's screenshot in the
  same batch, and the rules refuse to delete a screenshot that is already gone, so a report left
  without its screenshot makes that player's in-app deletion fail.

## Limits (web/assets/js/config.js and firestore.rules)

Message 10 to 2,000 characters, email up to 254, reason up to 500, app and browser details up to
100 each (user agent 400), player ID 10 to 128 letters and digits, screenshot up to 700,000
characters and 4,096 px per side, one send per minute. `__tests__/web/config-test.js` fails if
`config.js` and `firestore.rules` disagree.
