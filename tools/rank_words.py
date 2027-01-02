#!/usr/bin/env python3
"""Put content/dict/common.json in the order words are met in anime, drama and books.

    python3 -I tools/rank_words.py anime.csv drama.csv everything.csv

JMdict's own marks come from newspapers, which put "the said firm" and "political circles" before
"to run away" and "promise". The lists are the frequency lists of https://jiten.moe (CC BY-SA 4.0),
downloaded from there as CSV: Word, Form (its reading), Rank. A word's place is the average of its
ranks, on a logarithmic scale. Run after build_dictionary.py and before order_words.py.
"""
import csv
import json
import math
import pathlib
import sys

COMMON = pathlib.Path(__file__).resolve().parent.parent / "content" / "dict" / "common.json"
UNRANKED = 200000


def table(path):
    exact, loose = {}, {}
    with open(path, encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            rank = int(row["Rank"])
            exact.setdefault((row["Word"], row["Form"]), rank)
            loose.setdefault(row["Word"], rank)
    return exact, loose


def main(paths):
    tables = [table(p) for p in paths]
    words = json.loads(COMMON.read_text(encoding="utf-8"))

    def rank(entry, exact, loose):
        head, reading = entry[0], entry[1]
        spellings = [head, *entry[3:4]]
        found = [exact[key] for s in spellings for key in ((s, reading), (reading, s)) if key in exact]
        return min(found or [loose[s] for s in spellings if s in loose] or [UNRANKED])

    def place(entry):
        return sum(math.log(rank(entry, *t)) for t in tables) / len(tables)

    missing = sum(all(rank(e, *t) == UNRANKED for t in tables) for e in words)
    words.sort(key=place)
    COMMON.write_text(json.dumps(words, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(words)} words in order, {missing} without a rank went last")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
