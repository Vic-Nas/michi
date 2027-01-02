# Credits

Michi is under the Business Source License 1.1, see [LICENSE](LICENSE). The material below comes
from other people and keeps its own licence.

- Stroke order data: [KanjiVG](https://kanjivg.tagaini.net/), © Ulrich Apel, licensed
  CC BY-SA 3.0. `content/strokes.json` is made from it, cut down to the characters the course
  and its dictionary words use (`tools/build_strokes.py`), and keeps that licence. Rarer characters
  are loaded from a pinned release.
- Memory scheduling: the [FSRS](https://github.com/open-spaced-repetition) algorithm by
  Jarrett Ye and the open spaced repetition community, implemented here.
- Firebase JavaScript SDK, © Google, Apache License 2.0. Loaded from Google's servers when
  accounts are set up.
- The sound check uses
  [japanese-hubert-base-phoneme-ctc](https://huggingface.co/prj-beatrice/japanese-hubert-base-phoneme-ctc)
  by prj-beatrice (Apache License 2.0), fine-tuned from rinna's Japanese HuBERT on the ReazonSpeech
  recordings, in the 8-bit ONNX form published with
  [charsiu-js](https://huggingface.co/mnaoizyyy/charsiu-js-models), and run with
  [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). Both are downloaded only if
  you ask for the check.
- `content/accent.json`, where the pitch falls in each word, is taken from
  [Kanjium](https://github.com/mifunetoshiro/kanjium) by Uros O.
  ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), cut down to the words of
  the course and the common dictionary words. See `tools/build_accents.py`.

## Open data in the course

`content/stage3.json` to `content/stage6.json`, `content/sentences/` and
`content/classes.json` are adapted from open data and are available under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), as that data requires:

- [OpenJLPT](https://github.com/evanclan/OpenJLPT) (CC BY-SA 4.0), which uses
  [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) and
  [KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html) (Electronic Dictionary Research
  and Development Group, CC BY-SA 4.0),
  [Jonathan Waller's JLPT lists](https://www.tanos.co.uk/jlpt/) (CC BY), and
  [Tatoeba](https://tatoeba.org) sentences (CC BY 2.0 FR).
- Changes made to that data: entries already taught in stages 0 to 2 left out, vulgar and
  unsuitable entries and sentences filtered out, entries regrouped into units and lessons,
  sentences tagged with the words they use, and ordering exercises derived from examples. See
  `tools/import_openjlpt.py`.

## The order of words

The order in which words are taught and offered, in the files above and in
`content/dict/common.json`, follows the frequency lists of [Jiten](https://jiten.moe) (anime,
drama and all works together, CC BY-SA 4.0), combined by `tools/rank_words.py` and
`tools/order_words.py`. These files are available under the same licence.

## The dictionary

`content/dict/` is adapted from [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html), the
property of the Electronic Dictionary Research and Development Group, used under the group's
[licence](https://www.edrdg.org/edrdg/licence.html) (CC BY-SA 4.0). Changes: split into small
files, meanings shortened, archaic and rare senses and explicit ones left out, and a list of the
common words kept with unsuitable ones removed. See `tools/build_dictionary.py`.

## The rest

The lessons, explanations and stories of stages 0 to 2 (`content/units/`), and the stories of
stages 3 to 6 (`content/stories/` and `content/side/`), were written for Michi and are covered by
[LICENSE](LICENSE).
