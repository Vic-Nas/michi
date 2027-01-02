#!/usr/bin/env python3
"""Write content/classes.json: how each verb and adjective of the course changes its ending.

Usage: python3 -I tools/word_classes.py <OpenJLPT folder>

The types come from the OpenJLPT vocabulary lists (the same data the later stages are built from).
A word listed there under another spelling is matched by reading and meaning.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"
DATA = Path(sys.argv[1]) / "data" / "json"
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")
U_ROW = "うくぐすつぬぶむる"
# Where the lists are missing a word or mean another one with the same spelling.
OVERRIDES = {"きる": "v1", "いる": "v1", "くれる": "v1", "かえる": "v5", "はいる": "v5", "はしる": "v5", "しる": "v5", "わかる": "v5", "つづく": "v5", "きれい": "na", "いい": "ii",
             # Spoken words the lists do not have.
             "ぼーっとする": "suru", "だらだらする": "suru", "散歩する": "suru", "気にする": "suru", "寝落ちする": "suru",
             "変身する": "suru", "迷う": "v5", "気になる": "v5", "落とす": "v5", "やらかす": "v5", "寝過ごす": "v5",
             "切らす": "v5", "びびる": "v5", "起こす": "v5", "乗り遅れる": "v1", "ばれる": "v1",
             # Frequent words put in place of misread ones in the lists.
             "頑張る": "v5", "食う": "v5", "つく": "v5", "持ってくる": "kuru", "手に入れる": "v1", "巻き込む": "v5", "待たせる": "v1", "お世話になる": "v5",
             "傷つける": "v1", "大きくなる": "v5", "着替える": "v1", "手に入る": "v5", "気持ち悪い": "i", "見守る": "v5", "乗り越える": "v1", "名乗る": "v5",
             "大人になる": "v5", "にくい": "i", "放つ": "v5", "向き合う": "v5", "知れる": "v1", "気がつく": "v5", "見捨てる": "v1", "追い詰める": "v1",
             "生き残る": "v5", "閉じ込める": "v1", "かく": "v5", "マジ": "na", "勝手": "na", "不可能": "na", "具体的": "na", "しなやか": "na"}


def course_words():
    index = json.loads((ROOT / "course.json").read_text(encoding="utf-8"))
    for stage in index["stages"]:
        if stage.get("file"):
            units = json.loads((ROOT / stage["file"]).read_text(encoding="utf-8"))["units"]
        else:
            units = [json.loads((ROOT / "units" / f"{u}.json").read_text(encoding="utf-8")) for u in stage["units"]]
        for unit in units:
            for lesson in unit["lessons"]:
                for jp, en, *tag in lesson.get("words", []):
                    yield MARK.sub(r"\1", jp), MARK.sub(r"\2", jp), en, (tag[0] if tag else "")


def entries():
    by_word, by_reading = {}, {}
    for level in ("n5", "n4", "n3", "n2", "n1"):
        data = json.loads((DATA / "vocab" / f"{level}.json").read_text(encoding="utf-8"))
        rows = data if isinstance(data, list) else next(v for v in data.values() if isinstance(v, list))
        for row in rows:
            by_word.setdefault(row["word"], row)
            by_reading.setdefault(row["reading"], []).append(row)
    return by_word, by_reading


def meaning(text):
    return set(re.findall(r"[a-z]{3,}", text.lower())) - {"the", "and", "for", "not"}


def class_of(plain, en, pos):
    verb = en.startswith("to ") and plain[-1:] in U_ROW
    if verb and plain.endswith("する"):
        return "suru"
    if verb:
        if "vk" in pos:
            return "kuru"
        if "v5k-s" in pos:
            return "iku"
        if "v1" in pos:
            return "v1"
        # Honorific verbs (v5aru) have their own polite form and are left out.
        if any(p.startswith("v5") and p != "v5aru" for p in pos):
            return "v5"
        return None
    if "adj-ix" in pos:
        return "ii"
    if "adj-i" in pos and plain.endswith("い"):
        return "i"
    if "adj-na" in pos:
        return "na"
    return None


def main():
    by_word, by_reading = entries()
    out, missing = {}, []
    for plain, reading, en, tag in course_words():
        key = plain + (f":{tag}" if tag else "")
        stem = plain[:-2] if plain.endswith("する") and len(plain) > 2 else plain
        row = by_word.get(plain) or by_word.get(stem)
        if not row:
            same = [r for r in by_reading.get(reading, []) if meaning(r["meanings"] and ", ".join(r["meanings"])) & meaning(en)]
            row = same[0] if same else None
        cls = OVERRIDES.get(plain) or class_of(plain, en, (row or {}).get("pos") or [])
        if cls:
            out[key] = cls
        elif en.startswith("to ") and plain[-1:] in U_ROW:
            missing.append(plain)
    (ROOT / "classes.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    counts = {}
    for cls in out.values():
        counts[cls] = counts.get(cls, 0) + 1
    print("classified", counts)
    print("verbs without a type", len(missing), " ".join(missing))


main()
