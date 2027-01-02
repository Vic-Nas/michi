# Michi: design, version 2

Michi (道, "road") takes someone from no Japanese to understanding real Japanese and using it,
on a phone, in sittings of any length. Each sitting should feel like a small step into a
language you can increasingly follow, not like working through a deck.

## 1. What was wrong with version 1

An independent review ran the planner for a simulated year. The findings that shape this
version:

| Problem | Evidence |
|---|---|
| It ends, then loops | All 31 units passed on day 88 at 30 minutes a day, then the same stories forever |
| A fixed playlist, not a tutor | The whole sitting was decided before it started, and barely reacted to the learner |
| Flashcards in disguise | 52% of steps were multiple choice |
| Far too little to read and hear | About 200 story lines in total |
| Thin preferences | Minutes, days and a few switches. No goals, interests or first language |
| Reviews repeated one sentence | Build and translate drills always reused the first example |
| Looked like a form | Text on white cards, no scenes, no characters, no sense of place |

## 2. Principles

Evidence: **A** several studies or a meta-analysis, **B** limited studies, **C** design
judgement, to be checked against real usage.

| Principle | What the app does | |
|---|---|---|
| Understanding is the reward | Progress is shown as things you can now understand, starting with real sentences | C |
| Lots of input at your level | Sentences and stories where you know all but one thing | B |
| Recall beats rereading, spaced out | Every item is asked again shortly before it fades | A |
| Never a review pile | Due items are woven into new sentences and activities, with no debt counter | C |
| Produce every day | Type, build, say or write, not only choose | A (grammar) |
| Train the ear early | "Which did you hear?" with instant feedback, aimed at your first language's weak spots | A |
| Neither too easy nor too hard | Difficulty is steered toward about 85% success | C |
| Choice and variety | A suggested next step plus alternatives, never the same kind twice running | B |
| Story over points | A continuing illustrated story and a road you travel. No hearts, no punishing streaks | A (story) |
| Forgiving goals | A weekly goal with slack. A missed day costs nothing | B |
| No end | Generated practice, a large sentence bank and your own texts | C |

## 3. The learner model

- **Memory** for each item and each way of knowing it (read, hear, produce, write), scheduled
  with FSRS.
- **Ability** for each of those ways, estimated from every answer, used to pick how hard the
  next question should be.
- **Confusions**: what you picked when you were wrong. Repeated pairs (シ and ツ, に and で,
  おばさん and おばあさん) get their own contrast drill.
- **Pace** of new material: a daily amount from your minutes and pace, less when things are not
  landing, only a trickle while much is waiting for review.
- **Taste**: what you skip.

## 4. The director

The app does not build a sitting in advance. After each activity of two to five minutes it
chooses the next one from what is possible now, weighing time left, what is about to be
forgotten, the balance between taking in, producing, studying and speed, what you did last, how
you are doing right now, your goals and your taste. It offers the choice with its reason, and
alternatives. You can always take something else. A short sitting is balanced with the ones
before it, so five minutes a day still brings speaking, writing and stories round.

| Activity | What you do | Load |
|---|---|---|
| Story | An illustrated, voiced scene. Tap any word | medium |
| New words | Meet a handful inside sentences and use them at once | medium |
| Mix | Fading items inside fresh sentences: fill, build, type, hear | medium |
| Read | Fresh sentences at your level, one at a time, tap for help | light |
| Listen | Hear first, then show what you understood | light |
| Ear gym | Tell apart sounds that are hard for you | light |
| Talk | A situation to get through, saying or building your lines | heavy |
| Brush | Write characters and words from memory | medium |
| Pattern lab | Work out a grammar pattern from examples, then use it | heavy |
| Real life | Menus, station boards, prices, times, messages | medium |
| Sprint | A short race on what you already know | light |
| Your text | Paste Japanese you care about and learn from it | any |

## 5. Adapting

| Signal | Response |
|---|---|
| Success falling below 70% | Easier ways of asking, no new items |
| Success above 92% | Harder ways of asking, new items sooner |
| Nearly all right and answered at once | A look ahead, skipping what is shown to be known. One that finds nothing makes the next wait twice as long |
| An item missed | Asked once more a few questions later |
| Same confusion repeatedly | A contrast drill is queued |
| An activity skipped repeatedly | Offered less often, never forced |
| More errors | Lighter activities |
| A sentence flagged as wrong | It is gone, or its pattern comes up less |
| A week or more away | A short check first, then what can still be saved |
| "I already know this" | A proof that grows with what it skips, then checks over the next weeks |

## 6. Content, and why it does not run out

The units end, the words do not. Lessons then carry on with the next most used words of JMdict
(about 20,000 beyond the course), and any word in a pasted text can be taken up the same way.

| Stage | Name | Words | Kanji | Grammar | Source |
|---|---|---|---|---|---|
| 0 | Sounds and hiragana | | | | written for Michi |
| 1 | Katakana and first sentences | | | | written for Michi |
| 2 | First conversations | 680 in all | 104 | 67 | written for Michi |
| 3 | Everyday life (about N5 and N4) | about 900 more | about 150 | about 130 | OpenJLPT |
| 4 | Independent (about N3) | about 1,600 | about 390 | about 100 | OpenJLPT |
| 5 | Upper intermediate (about N2) | about 1,800 | about 400 | about 120 | OpenJLPT |
| 6 | Advanced (about N1) | about 3,000 | about 1,300 | about 120 | OpenJLPT |
| 7 | Beyond | open | open | open | your texts, AI |

JLPT levels are unofficial estimates.

- About 7,800 real example sentences, each tagged with the words it needs, so the app can pick
  ones you have not seen that fit what you know.
- Sentences are also composed from checked patterns and the words you know, mixed with the real
  ones, so they do not run out. Wrong answers differ from the right one in a single thing
  (tense, person, place), so a sentence has to be read and not guessed.
- Every unit has a story, written for Michi, so reading and listening go on at every level.
- Later grammar is composed too, from tables of endings, joinings and set shapes (`js/patterns.js`).
- The level is never fixed by one test. When answers are nearly all right, the app offers to
  check further ahead and skips what is shown to be known. If skipped material is then forgotten,
  it is taught again and its unit reopens. The pace of new material follows recent accuracy.
- Numbers, times, prices, menus and timetables are generated.
- Conjugation practice is generated from the verbs and adjectives you know.
- Your own texts: paste lines from a show, a song or a message.

Open data contains mistakes and some sentences unfit for a learning app. Sensitive ones are
filtered out when the content is built. All the rest has been read once, line by line, by AI:
sentences, meanings, grammar, drills, stories, and composed sentences from every pattern. About one
real sentence in fifteen and one meaning in ten of stages 3 to 6 needed a correction. No native
speaker has read it, and a single reading misses things.

So every sentence also has a report link, two taps and nothing to type, and saying "the Japanese is odd" or "the translation is wrong"
has an effect without anybody reading the report (`js/doubts.js`):

- A real sentence is gone for the learner who flagged it. For a composed one, which would hardly
  come back anyway, its pattern and that pattern with those words become rarer, more with each flag.
- Once a day the Apps Script adds up the reports of signed-in learners. A beginner's counts a
  quarter, an advanced learner's fully, and nobody counts twice for the same thing. The app then
  shows those sentences and patterns less to everyone signed in.
- Nothing becomes impossible (one chance in twenty is left), so practice does not run out. The
  owner page lists the reports, and deleting one ends its effect.

### What a learner sees, and where it comes from

| On screen | Comes from | What limits it |
|---|---|---|
| Lessons | `content/units/` (written for Michi) and `content/stage3.json` to `stage6.json` (OpenJLPT, corrected) | The order of the course |
| Reviews | Items already met | Only what is close to being forgotten |
| Wrong answers to choose from | Items of the same kind | Characters already met |
| Sentences to read, hear or type | `content/sentences/` (real), and sentences composed by `js/maker.js` from `js/patterns.js` and `js/lexicon.js` | Real: at most one new word, and only kana already met. Composed: words and grammar already met |
| Stories | `content/stories/`, `content/side/` and the units | Open once their unit is done |
| Ear training | Fixed pairs in `js/ears.js` | Characters already met |
| Prices, times, menus, signs | Generated by `js/life.js` | After the units on numbers |
| Verb endings | Generated from verbs already met | The forms already taught |
| Level check and "Skip ahead" | Course items not yet taught | Nothing, on purpose: they look for what you already know |
| Your own text | What you paste, and the dictionary | Nothing |
| AI comments | Google's Gemini, only on request | The daily limit |

Kanji not yet known have their reading above them, also in explanations, titles and answers. The
content check refuses a kanji without one.

## 7. Preferences

Asked in a short setup, changeable any time, and partly learned from use:

- **Why Japanese:** shows and anime, reading, travel, talking, writing. Steers activities.
- **Time:** minutes per weekday, and when you usually study.
- **Experience:** new, or a placement check.
- **First language:** asked after the first sitting. French gets its own ear training.
- **Pace:** gentle, steady, brisk.
- **Right now:** no sound, no speaking or no handwriting, from the exercise itself or from Settings.
- **Comfort:** readings above kanji, roman letters, text size, theme, sound effects, vibration.

## 8. Sounds for French speakers

Vowel length (おばさん / おばあさん) and doubled consonants (きて / きって) carry meaning in
Japanese, and French has neither contrast, so they are drilled first and checked against your
results. Notes compare う, the
tapped r and ん with their nearest French sounds.

## 9. Interface

- A paper and ink identity, vermilion and indigo, drawn icons, original illustrations.
- Stories play like a short animation: a scene, characters with faces, one voiced line at a
  time.
- Feedback the way Japanese teachers mark: a circle or a cross, and a flower circle (花丸) for a
  flawless run. Optional sounds and vibration.
- The road: a map of places you walk through, with a stamp book for milestones.
- Four tabs: Today, Road, Library, Me.
- A sitting hides the tabs, so that a slip of the thumb does not end it. Pause leads back to
  Today, and the wheel leads to Settings and back to the same question.
- Settings is a list of sections that shows the current choice where there is one.

## 10. Grading without AI

Choices, ordering and typing are exact, with accepted variants. Handwriting is compared with
KanjiVG reference strokes: number, order, direction and shape. AI never passes or fails anyone.

Speaking is checked sound by sound by a small model that runs on the phone, after one download.
It was trained on native recordings and names what differed: a sound, a vowel's length, a small
っ or ん. It was chosen over the alternatives: speech recognition writes down the words it
expects and forgives too much, a recording made by a machine voice measures how unlike that
voice the learner is, and the paid scoring services need a secret key, which a free static site
cannot hold. Without the model, the phone's recognition and the learner's own ear do the job.
For single words the pitch is drawn against the dictionary's melody, as advice only.

What was measured, in a desktop browser, not yet on a phone. The rules were first adjusted on 16
recordings, so they were then tried on 45 others, by four native speakers, that had never been
used: 40 came through with nothing flagged, and 6 of their 584 beats (1%) were flagged wrongly.
With slips planted in the expected line, 687 of 692 were caught: wrong sounds, a missed or added
っ or ん, vowels too long or too short. These are native voices with slips made on paper. How it
does with learners' voices is not known yet, and the melody check has only been tried on a
handful of words.

## 11. AI, accounts and owner

AI is optional and capped, used only for comments, explanations, extra reading and conversation,
always with a path that does not need it: off until the learner turns it on, model names and
limits held in server settings, a timeout and shape check on every reply, and switched off for
an hour after repeated failures. Google sign-in syncs progress, reminder emails come from Apps
Script, and the owner page shows learners, errors, reports, limits and reminder runs. Recordings
are not stored.

## 12. Build order

Each part ends in a working app.

1. Fix the errors the review found.
2. Content for every level, with the sentence bank.
3. The learner model, the director and the activities.
4. The new interface, illustrated stories and the road.
5. Ear gym, real life, pattern lab, your own text.
6. Google sign-in, sync, reminders, AI conversation.

## 13. Limits to be open about

- Reaching the top level takes thousands of hours. The app shows pace and never promises a date.
- The sound check knows which sounds came out, not how pleasant the accent is. A person still
  judges that better.
- Voices are the phone's own, and their quality varies.
- Later stages come from open data and are less polished than the first three.
- There is no certificate. Nobody watches who is answering, so a diploma from an app proves
  nothing to an employer or a school, and a pretty one would pretend otherwise. What does count is
  the JLPT, and the stages are named after its levels so that it is clear which to sit. It tests
  no speaking or writing.
- In the first months about six questions in ten are still "pick one of four", because that is how
  new things are first asked. Typing, building, writing and speaking take over as words settle.
- The course has been read in full by AI and checked by program, but not by a native proofreader.
- Anime itself cannot be shipped. Your own text is the bridge to it.
