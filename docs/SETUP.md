# Running and hosting

## Run it locally

No build step and no dependencies.

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/>. The logic tests are at <http://localhost:8765/tests.html>
and the content check is `python3 tools/validate_content.py`. On a slow computer,
`tests.html?part=1&of=3` and so on run a share of the tests each. `tools/measure.html` shows how often
months of practice repeat themselves, and `tools/climb.html` how fast someone who already knows
the material moves up.

Before publishing, run `python3 tools/stamp.py`. It names the offline copy after the files in it,
and phones only notice a new version when that name changes. The content check fails without it.
Each release also gets a git tag with the number from `js/config.js`, such as `v1.3.0`.

Other tools, for remaking data from its sources (each explains itself at the top of the file):
`import_openjlpt.py`, `build_dictionary.py`, `rank_words.py`, `order_words.py`, `word_classes.py`,
`build_accents.py` and `build_strokes.py`.

## Put it online

The app is static files, so GitHub Pages serves it as it is. Without the steps below it runs
fully on each phone, with no accounts and no AI.

### Accounts, sync and AI (Firebase, free Spark plan)

1. Create a Firebase project and add a web app to it.
2. Put the web app's settings in `js/config.js` (`firebaseConfig`). They are public by design:
   every visitor's browser needs them, so a build secret would not hide them. GitHub will still
   flag the `apiKey`. Close that alert as "won't fix" and do not revoke the key. What protects
   the project is `firestore.rules`, App Check on AI Logic, and keeping the Generative Language
   API out of the key's allowed APIs.
3. Authentication: enable the Google provider and add your Pages domain to the authorised
   domains. In the Google Cloud console, open the OAuth client Firebase created for the web,
   add the app's address (for example `https://you.github.io`) as a JavaScript origin, and add
   the app page and `admin.html` there as redirect addresses. Put that client id in
   `js/config.js` (`googleClientId`). The app signs in through its own address because some
   phone browsers lose Firebase's own sign-in window.
4. Firestore: create the database and publish `firestore.rules`.
5. App Check: register the web app with a reCAPTCHA Enterprise key and put the site key in
   `js/config.js` (`appCheckSiteKey`).
6. AI Logic: enable it with the Gemini Developer API.

### Owner page

Open `admin.html`, sign in, and create the document the page names in the `admins` collection.
Later it is reached from Settings, under your account.
It shows signed-in learners (people without an account are never recorded), activity, reports, errors and AI use, and changes the AI models, limits
and the message shown to everyone.

### Reminder emails (Google Apps Script)

1. Create a project at <https://script.google.com>, copy in `apps-script/reminders.gs` and
   `apps-script/appsscript.json`, and set `PROJECT` to the Firebase project id and
   `APP_URL` to the address of the app, for the links in the emails.
2. Run `install` once and allow the access it asks for.

The same script adds up reported sentences once a day, so that the app shows them less.

After a change to `reminders.gs` here, paste it in again: the copy at Google does not update
itself. The owner page warns when the script has been silent for three hours.

A personal Google account can send about 100 of these emails a day.

## Limits of the free services

- Firestore allows about 20,000 writes a day, roughly 200 signed-in learners practising half an hour daily. People without an account use none of it.
  Past that, syncing pauses until the next day and phones keep working.
- The free AI allowance is small and changes. The owner page sets the models and the caps, and
  the app switches AI off for an hour after repeated failures.
- Google's free AI terms do not allow offering it to people in the European Economic Area,
  Switzerland or the United Kingdom, and require users to be 18 or older. Learners must confirm
  this before AI is switched on for them.

## Layout

| Path | What |
|---|---|
| `content/` | Course stages and units as JSON, and the dictionary in `content/dict/` |
| `js/` | The app (plain JavaScript modules) |
| `js/views/`, `js/ex/` | Screens and exercises |
| `firestore.rules` | Who may read and write what |
| `apps-script/` | Reminder emails |
| `tools/` | Content check, dataset importers, study simulations and icon generator |
