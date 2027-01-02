# Michi (道)

A free Japanese course for your phone, from the first sound to advanced reading, listening,
speaking and writing. Open the link, choose how much time you have, and start.

## What it does

- Teaches kana, then words, grammar and kanji up to an advanced level.
- Chooses what comes next every few minutes, from what is fading, how things are going and what
  you want Japanese for: new words, sentences to read or hear, stories, grammar practice,
  writing, speaking, checkpoints. You can always pick something else.
- Composes new sentences from the words and grammar you have met, to read, hear, build, type or
  say, plus verb ending drills and short accounts of somebody's day. No AI is involved: the
  patterns are written by hand, so it works offline and costs nothing.
- Brings things back just before you would forget them (FSRS scheduling). Mastery is your
  chance of recalling something today, so it falls without practice and is never "finished".
- Fits the time you have. Set minutes for each weekday, stop at any point and resume later.
- Trains your ear on the sounds that are easy to mix up, and practises prices, times, menus,
  signs and departure boards.
- Reads your own Japanese: paste a line, tap any word, and learn the new ones. A full
  Japanese-English dictionary is behind it.
- Does not stop when the units run out: lessons carry on with the next most used words, about
  twenty thousand of them.
- Shows progress as understanding: how many real sentences are now within your reach.
- Checks handwriting on the phone: number of strokes, order, direction, shape, and the small
  differences between look-alike characters.
- Records your voice so you can compare it with a model, checks with your phone's speech
  recognition that you were understood (if you allow it), and grades the flow: speed, time to
  start and pauses. It also tracks how fast you read.
- Has a level check for people who already know some Japanese.
- Works offline once opened, and without an account.
- Optional, with a Google sign-in: progress on several devices, reminder emails, and short
  AI comments. AI never grades, and the course is complete without it.

Nine units cover spoken Japanese: contractions, set phrases and the ways characters talk.
Longer stories, in `content/side/`, open along the way.

Content runs from kana to about the top JLPT level: roughly 7,900 words, 2,400 kanji and 500
grammar points, with about 7,900 tagged example sentences. Stages 0 to 2 are written for
Michi. The lessons of stages 3 to 6 are built from open data, so they are less polished, and
their stories are written for Michi, one per unit, and words are ordered by how often
they are used. Composed sentences practise the grammar of
stages 0 to 2 and much of the later grammar; verb drills cover the course's verbs, including
the later endings. The reasoning behind the design is in [docs/DESIGN.md](docs/DESIGN.md).

## Run it locally

No build step and no dependencies.

```bash
python3 -m http.server 8765
```

Then open <http://localhost:8765/>. The logic tests are at <http://localhost:8765/tests.html>
and the content check is `python3 tools/validate_content.py`. `tools/measure.html` shows how often
months of practice repeat themselves.

## Put it online

The app is static files, so GitHub Pages serves it as it is. Without the steps below it runs
fully on each phone, with no accounts and no AI.

### Accounts, sync and AI (Firebase, free Spark plan)

1. Create a Firebase project and add a web app to it.
2. Put the web app's settings in `js/config.js` (`firebaseConfig`). They are public by design.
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
It shows learners, activity, reports, errors and AI use, and changes the AI models, limits
and the message shown to everyone.

### Reminder emails (Google Apps Script)

1. Create a project at <https://script.google.com>, copy in `apps-script/reminders.gs` and
   `apps-script/appsscript.json`, and set `PROJECT` to the Firebase project id.
2. Run `install` once and allow the access it asks for.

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

## Licence

[Business Source License 1.1](LICENSE). You can read, change and share the code, and use your
own copy for your own non-commercial learning. Other production use needs permission. Each
version becomes Apache 2.0 on 2031-01-01 or four years after it was published, whichever comes
first. Data from other people keeps its own licence, see [NOTICE.md](NOTICE.md).
