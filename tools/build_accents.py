#!/usr/bin/env python3
"""Write content/accent.json: where the pitch falls in each word of the course and dictionary.

    python3 -I tools/build_accents.py <accents.txt>

accents.txt is the pitch accent list of Kanjium (github.com/mifunetoshiro/kanjium), CC BY-SA 4.0:
one word to a line, as written, its reading (empty when written in kana), and the number of the
mora the pitch falls after (0: no fall), several separated by commas. The first is taken.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")


def hiragana(text):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)


def wanted():
    """Every "written|reading" the app may ask for."""
    index = json.loads((ROOT / "course.json").read_text(encoding="utf-8"))
    for stage in index["stages"]:
        if stage.get("file"):
            units = json.loads((ROOT / stage["file"]).read_text(encoding="utf-8"))["units"]
        else:
            units = [json.loads((ROOT / "units" / f"{u}.json").read_text(encoding="utf-8")) for u in stage["units"]]
        for unit in units:
            for lesson in unit["lessons"]:
                for word in lesson.get("words", []):
                    yield MARK.sub(r"\1", word[0]).strip("〜～"), hiragana(MARK.sub(r"\2", word[0]).strip("〜～"))
    for entry in json.loads((ROOT / "dict" / "common.json").read_text(encoding="utf-8")):
        yield entry[0], hiragana(entry[1])


def main():
    listed = {}
    for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
        parts = line.split("\t")
        number = re.search(r"\d+", parts[2]) if len(parts) > 2 else None
        if number:
            listed.setdefault((parts[0], hiragana(parts[1] or parts[0])), int(number.group()))

    out = {f"{w}|{r}": listed[w, r] for w, r in wanted() if (w, r) in listed}
    (ROOT / "accent.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    path = ROOT / "course.json"
    text = path.read_text(encoding="utf-8")
    if '"accents"' not in text:
        path.write_text(text.replace("{\n", '{\n "accents": true,\n', 1), encoding="utf-8")
    print(len(out), "words with a pattern")


if __name__ == "__main__":
    main()
