#!/usr/bin/env python3
"""Put the words of the imported stages in order of use, and name their units.

    python3 tools/order_words.py anime.csv drama.csv everything.csv

The importer leaves words with no example sentence in order of their reading, so a lesson could
be eight words starting alike. Here each stage's words are dealt out again, the most used first
(by the same lists as tools/rank_words.py, looking at each spelling with its reading). Words a unit's story uses stay in that unit. Kanji follow the
words they are written in, and each unit takes its story's title. Safe to run again.

Moving a word to another unit leaves behind any progress on it, so run this only before
learners have reached these stages.
"""

import hashlib
import json
import math
import pathlib
import re
import sys

from rank_words import UNRANKED, table

CONTENT = pathlib.Path(__file__).resolve().parent.parent / "content"
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")


def plain(s):
    return MARK.sub(r"\1", s)


def reading(s):
    return MARK.sub(r"\2", s)


def heading(words):
    """A lesson's name: the first meaning of its first three words, without the notes in brackets."""
    return ", ".join(re.sub(r"\([^()]*\)", "", w[1]).split(",")[0].strip() for w in words[:3])


def main(paths):
    tables = [table(path) for path in paths]

    def use(word):
        """Smaller is more used. A rare spelling of a common word counts as rare, as it is met rarely."""
        written, read = (text(word[0]).strip("〜～") for text in (plain, reading))
        # The lists have "to greet" as a noun without its する.
        forms = [(written, read), (re.sub(r"する$", "", written), re.sub(r"する$", "", read))]

        def rank(exact, loose):
            return min([exact[f] for f in forms if f in exact] or [loose[w] for w, r in forms if w == r and w in loose] or [UNRANKED])

        ranks = [rank(*t) for t in tables]
        return sum(math.log(r) for r in ranks) / len(ranks), hashlib.sha1(written.encode()).hexdigest()

    titles = set()
    for number in (3, 4, 5, 6):
        path = CONTENT / f"stage{number}.json"
        stage = json.loads(path.read_text(encoding="utf-8"))
        stories = json.loads((CONTENT / "stories" / f"stage{number}.json").read_text(encoding="utf-8"))
        units = stage["units"]

        # Words: the story's own stay put, the rest are dealt out most used first.
        slots, loose = [], []
        for unit in units:
            story = "".join(plain(line[1]) for line in stories.get(unit["id"], {}).get("lines", []))
            for lesson in unit["lessons"]:
                for i, word in enumerate(lesson.get("words", [])):
                    written = plain(word[0]).strip("〜～")
                    if len(written) > 1 and written in story:
                        continue
                    slots.append((lesson["words"], i))
                    loose.append(word)
        for (words, i), word in zip(slots, sorted(loose, key=use)):
            words[i] = word
        for unit in units:
            for lesson in unit["lessons"]:
                if "words" in lesson:
                    lesson["t"] = heading(lesson["words"])

        # Kanji: each to the first unit whose words are written with it, as far as there is room.
        places = [[(lesson["kanji"], i) for lesson in unit["lessons"] for i in range(len(lesson.get("kanji", [])))]
                  for unit in units]
        written = ["".join(plain(w[0]) for lesson in unit["lessons"] for w in lesson.get("words", [])) for unit in units]
        seen = "".join(written)

        def first_use(entry):
            # In the order of the words that need them.
            return seen.find(entry[0]) % (len(seen) + 1)

        kanji = sorted((lesson[i] for unit in places for lesson, i in unit), key=first_use)
        chosen, left = [[] for _ in units], []
        for entry in kanji:
            home = next((u for u in range(len(units)) if len(chosen[u]) < len(places[u]) and entry[0] in written[u]), None)
            (chosen[home] if home is not None else left).append(entry)
        for u, unit_places in enumerate(places):
            while len(chosen[u]) < len(unit_places):
                chosen[u].append(left.pop(0))
            for (lesson, i), entry in zip(unit_places, chosen[u]):
                lesson[i] = entry
        for unit in units:
            for lesson in unit["lessons"]:
                if "kanji" in lesson:
                    lesson["t"] = "Kanji: " + " ".join(k[0] for k in lesson["kanji"])

        for unit in units:
            title = stories.get(unit["id"], {}).get("title")
            if title:
                name, n = title, 1
                while name in titles:
                    n += 1
                    name = f"{title} ({n})"
                titles.add(name)
                unit["title"] = name

        path.write_text(json.dumps(stage, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        print(path.name, len(units), "units,", len(loose), "words dealt out")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
