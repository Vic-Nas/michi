# Michi: course and product design

Michi (道, "road") takes someone from no Japanese at all to advanced reading, listening,
speaking and writing, on a phone, in sittings of any length. This document says what is
taught, in what order, how it is practised, and why. Code and content follow it.

## 1. What the app promises

| Promise | How it is kept |
|---|---|
| Starts from zero | Stage 0 begins with the sounds of Japanese, before any character |
| Reaches mastery | Seven stages up to C1, then an open-ended stage with no last lesson |
| Never "finished" | Mastery is a measured probability of recall, which falls with time |
| No lesson is missed | Every item belongs to a unit, and units open only after the one before is passed |
| Adapts to the learner | Scheduling per item and per skill, extra help on repeatedly failed items |
| Not repetitive | Many exercise formats, rotated; several activity types per sitting; a running story |
| Works without AI | AI only adds comments and extra texts. It never grades progress |

## 2. Research behind the choices

Each row is a finding, and what the app does about it.

| Finding | Source | In Michi |
|---|---|---|
| A balanced course spends similar time on meaning-focused input, meaning-focused output, deliberate study and fluency | Nation, "The four strands", 2007 | The daily planner budgets the four strands |
| Recalling something strengthens memory more than rereading it | Roediger and Karpicke, 2006 | Every review asks for an answer. There is no "just look" review |
| Reviews spread over time beat massed practice | Cepeda et al., 2006; Kim and Webb, 2022 (second languages) | FSRS scheduling, per item and per skill |
| Mixing grammar points produces more mistakes during practice and better results a week later, most for weaker learners | Nakata and Suzuki, 2019 | A new point is first practised alone, then mixed with older ones |
| Difficulty that the learner can overcome helps retention | Bjork, 1994 | Skills unlock in order: recognise, then recall, then produce |
| Producing an answer or a hint yourself is remembered better than reading one | Slamecka and Graf, 1978 | Repeatedly failed items ask the learner to write their own memory hook |
| Handwriting helps learn character shapes and their link to meaning. Typing helps the link to sound | Guan et al., 2011; Lyu et al., 2021 (Chinese) | Characters are drawn and typed. Neither replaces the other |
| Comfortable reading needs about 98% of the words to be known | Hu and Nation, 2000 | Stories and listening use taught words. A new word is glossed |
| Speaking and writing push learners to notice what they cannot yet say | Swain, 1985 | Output blocks every day, not only after "enough" input |
| Motivation lasts longer with choice, visible competence and no coercion | Ryan and Deci, 2000 | Preferences, "you can now" lists, no punishing streaks |

What is **not** settled by research, and is a design judgement here: block lengths of three to
eight minutes, the exact format rotation, and the story thread. They are there against boredom
and should be checked against real usage data (the owner page records it).

## 3. Course map

**Status:** stages 0 to 2 are written (188 kana entries, 560 words, 104 kanji, 39 grammar points,
fewer words than the target in the table). Stages 3 to 7 are designed here and not yet written.

Level labels follow the CEFR scale that Japan's "Reference Framework for Japanese Language
Education" (日本語教育の参照枠, Agency for Cultural Affairs, 2021) also uses. JLPT labels are
approximate and unofficial, since no official word or kanji list exists.

| Stage | Name | About | You can, at the end | Characters | Words (cumulative) |
|---|---|---|---|---|---|
| 0 | Sounds and hiragana | pre-A1 | hear Japanese syllables, read and write all hiragana | 46 kana and their variants | ~80 |
| 1 | Katakana and first sentences | pre-A1 | read signs and menus, introduce yourself | 46 katakana and variants | ~200 |
| 2 | Daily basics | A1, ~N5 | talk about time, places, routines, likes | ~100 kanji | ~800 |
| 3 | Getting around | A2, ~N4 | handle errands, describe past and plans | ~300 kanji | ~1,500 |
| 4 | Independent | B1, ~N3 | follow everyday conversation and simple native material | ~650 kanji | ~3,700 |
| 5 | Upper intermediate | B2, ~N2 | read news, watch shows with support, argue a view | ~1,000 kanji | ~6,000 |
| 6 | Advanced | C1, ~N1 | read most things, understand unscripted speech | 2,136 jōyō kanji | ~10,000 |
| 7 | Beyond | C2 | native material, formal and literary styles, long writing | any | open |

Stage 7 has no final unit. It combines native material the learner chooses (including shows
they already know), review of what was met there, and writing and speaking tasks.

### Honest pacing

Published self-reported figures for learners who did not already know Chinese characters put
N3 at roughly a thousand to seventeen hundred hours and N1 at several thousand. At an hour a
day that means years. The app shows pace from the learner's own data and never promises a date.

## 4. How a sitting works

1. The learner sets minutes per weekday. Any number works, including none.
2. The planner fills the time with blocks of three to eight minutes: warm-up review, new
   lesson, practice of the new items, reading or listening, writing, speaking, speed round.
3. Blocks the learner cannot do now are left out (no audio, no microphone, no drawing). Their
   items stay due and are never marked failed.
4. Every answer is saved at once. Leaving and returning resumes at the same question.
5. Only active time counts. A timed answer that was interrupted is thrown away.
6. Too many due reviews? New material slows down until the pile is manageable.
7. After a week or more away, a short check runs first and the backlog is spread out.

## 5. Items, skills and mastery

Items are kana, words, kanji, and grammar points. Each has separate skills, each with its own
memory schedule:

| Item | Skills, in the order they unlock |
|---|---|
| Kana | read it, recognise it by ear, write it |
| Word | meaning, by ear, say or type it from meaning |
| Kanji | meaning, reading inside a word, write it |
| Grammar | choose it, build a sentence with it, produce it |

A skill unlocks when the previous one has held for a couple of days. Scheduling uses FSRS
(version 5 formulas) with a target recall of 90%. **Mastery** shown to the learner is the
average probability of recalling each learned skill today. It drops when not reviewed and can
never reach a permanent 100%.

A unit is passed with a checkpoint: at least 80% right across reading, listening and recall.
Only exactly checkable answers count. AI opinions never pass or fail anyone.

## 6. Against boredom and overload

- A sitting changes activity every few minutes.
- The same item is not asked the same way twice in a row.
- Example sentences rotate.
- A story with the same characters runs through the units and reuses what was learned.
- Items failed four times get a different treatment: look at the parts, write your own hook.
- No lost streaks, no hearts, no guilt messages. A holiday switch pauses reminders.
- Progress is shown as things the learner can now do, not only points.

## 7. Grading without AI

- **Choice, ordering, typing:** exact, with accepted variants (kana or romaji, common spellings).
- **Handwriting:** stroke count, order, direction and shape, compared with KanjiVG reference
  strokes. It does not judge calligraphy. "I was right" overrides it.
- **Listening:** exact answers to what was spoken by the phone's Japanese voice.
- **Fluency:** answers per minute, time to first sound, pauses and speaking time, measured on
  the phone.
- **Pronunciation:** the learner hears the model and their own recording. Where the phone
  offers speech recognition, it shows what it heard, as a hint only.

## 8. AI: where it is allowed, and its limits

AI is used for four things: comments on free writing, comments on a recorded answer, an
explanation of a wrong answer, and extra reading texts at the learner's level.

| Rule | Reason |
|---|---|
| Never decides progress, unlocking or scheduling | Wrong or unavailable AI must not damage anyone's course |
| Off until the learner turns it on, with a notice | Free-tier data may be used and read by Google; 18+ only; not for the EEA, Switzerland or the UK |
| Daily cap per learner, set by the owner | The free quota is shared by everyone and changes without warning |
| Model names and caps live in server settings | Models are retired; no code change should be needed |
| Timeout, shape check on every reply, shown as plain text | A bad reply must not break a screen |
| After repeated failures it switches itself off for an hour | No hammering a broken service |
| Generated texts using too many unknown characters are discarded | Keeps input at the learner's level |
| Every AI task has a non-AI path (model answer and self-check) | The course stays complete |

## 9. Architecture

- A static web app (no build step) on GitHub Pages, installable, and usable offline.
- Progress is saved on the phone at once. With Google sign-in it also syncs to Firestore, and
  moves with the learner to any phone.
- Without sign-in, or if Google is down, everything except sync and AI still works.
- Reminders: a Google Apps Script emails learners who asked for it and have not practised.
- Stroke data: KanjiVG. Planned source of vocabulary and kanji data for the higher stages:
  OpenJLPT.

## 10. Owner page and privacy

The owner page shows sign-ups, active learners, minutes studied, where learners are in the
course, reported content mistakes, app errors and AI use, and edits the AI settings.

Stored per learner: name, email, preferences, progress, study time, error reports and content
reports. **Not stored:** recordings, or free writing sent to AI. Learners can download or
delete their data. The privacy page in the app says the same in plain words.

## 11. Limits to be open about

- Pronunciation and free-speech grading are approximate. A teacher or native speaker is still
  better, and the app should say so.
- Level labels are estimates, not exam guarantees.
- The higher stages will be built from open data and will be less hand-crafted than the first
  ones.
- Free Google limits can change. The course itself does not depend on them.
