"""Check the course for the mistakes that would confuse a learner or break the app.

The central rule: a unit may only show kana that have been taught by then, and kanji either
taught by then or written with a reading.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")
KANA = re.compile(r"[\u3041-\u309f\u30a1-\u30fc]")
KANJI = re.compile(r"[\u3400-\u9fff々]")
SMALL = "ゃゅょャュョァィゥェォ"

errors = []
warnings = []


def plain(s):
    return MARK.sub(r"\1", s)


def reading(s):
    return MARK.sub(r"\2", s)


def main(only_existing=False):
    index = json.loads((ROOT / "course.json").read_text())
    taught, kanji, ids = set(), set(), {}
    counts = {"kana": 0, "words": 0, "kanji": 0, "grammar": 0, "units": 0}
    for stage in index["stages"]:
        for uid in stage["units"]:
            path = ROOT / "units" / f"{uid}.json"
            if not path.exists():
                if not only_existing:
                    errors.append(f"{uid}: file is missing")
                continue
            try:
                unit = json.loads(path.read_text())
            except json.JSONDecodeError as e:
                errors.append(f"{uid}: {e}")
                continue
            counts["units"] += 1
            check_unit(uid, unit, taught, kanji, ids, counts)
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("ERROR:", e)
    print(counts, f"{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


def check_unit(uid, unit, taught, kanji, ids, counts):
    for key in ("id", "title", "cando", "lessons", "story", "talk", "prompt"):
        if not unit.get(key):
            errors.append(f"{uid}: no {key}")
    if unit.get("id") != uid:
        errors.append(f"{uid}: id says {unit.get('id')}")
    taught.update(unit.get("also", ""))

    def text(s, where, need_kanji_reading=True):
        if "{" in MARK.sub("", s) or "}" in MARK.sub("", s):
            errors.append(f"{uid} {where}: broken furigana in {s}")
        for base, read in MARK.findall(s):
            if KANJI.search(read):
                errors.append(f"{uid} {where}: reading contains kanji in {s}")
        for ch in reading(s):
            if KANA.match(ch) and ch != "ー" and ch not in taught:
                errors.append(f"{uid} {where}: {ch} not taught yet in {reading(s)}")
                break
        if "ー" in reading(s) and "ー" not in taught:
            errors.append(f"{uid} {where}: long vowel mark not taught yet in {reading(s)}")
        bare = MARK.sub("", s)
        for ch in bare:
            if KANJI.match(ch) and ch not in kanji:
                errors.append(f"{uid} {where}: {ch} has no reading and is not taught in {s}")
        # Kanji without a reading stay unreadable to someone who has only just met them.
        if need_kanji_reading and KANJI.search(bare):
            warnings.append(f"{uid} {where}: kanji without reading in {s}")

    def add_id(i, where):
        if i in ids:
            errors.append(f"{uid} {where}: {i} already taught in {ids[i]}")
        ids[i] = uid

    for n, lesson in enumerate(unit.get("lessons", []), 1):
        where = f"lesson {n}"
        if not lesson.get("t"):
            errors.append(f"{uid} {where}: no title")
        for ch, romaji, *_ in lesson.get("kana", []):
            add_id(f"k:{ch}", where)
            taught.add(ch[0])
            if len(ch) > 1:
                taught.add(ch[1])
                if ch[1] not in SMALL:
                    errors.append(f"{uid} {where}: odd kana {ch}")
            counts["kana"] += 1
        for entry in lesson.get("kanji", []):
            ch, en, on, kun, hint, example = entry
            add_id(f"j:{ch}", where)
            kanji.add(ch)
            counts["kanji"] += 1
            if not (on or kun) or not en or not hint:
                errors.append(f"{uid} {where}: incomplete kanji {ch}")
            if ch not in plain(example[0]):
                errors.append(f"{uid} {where}: example of {ch} does not contain it")
            text(example[0], where, False)
        for jp, en, *tag in lesson.get("words", []):
            add_id(f"w:{plain(jp)}" + (f":{tag[0]}" if tag else ""), where)
            counts["words"] += 1
            if not en:
                errors.append(f"{uid} {where}: {jp} has no meaning")
            text(jp, where)
        for g in lesson.get("grammar", []):
            add_id(f"g:{g['id']}", where)
            counts["grammar"] += 1
            for key in ("title", "pattern", "explain", "examples", "pick", "build", "make"):
                if not g.get(key):
                    errors.append(f"{uid} {g['id']}: no {key}")
            for jp, _ in g.get("examples", []):
                text(jp, g["id"])
            for sentence, answer, wrong, _ in g.get("pick", []):
                if sentence.count("__") != 1:
                    errors.append(f"{uid} {g['id']}: gap missing in {sentence}")
                if answer in wrong or len(set(wrong)) != len(wrong) or len(wrong) < 2:
                    errors.append(f"{uid} {g['id']}: bad choices for {sentence}")
                text(sentence.replace("__", answer), g["id"])
            for chunks, en, *alt in g.get("build", []):
                if len(chunks) < 2 or not en:
                    errors.append(f"{uid} {g['id']}: bad build {chunks}")
                for other in (alt[0] if alt else []):
                    if sorted(other) != sorted(chunks):
                        errors.append(f"{uid} {g['id']}: alternative uses other tiles {other}")
                text("".join(chunks), g["id"])
            for en, accept in g.get("make", []):
                if not en or not accept:
                    errors.append(f"{uid} {g['id']}: empty make")
                for form in accept:
                    text(form, g["id"], False)

    story = unit.get("story") or {}
    for who, jp, en in story.get("lines", []):
        if not en:
            errors.append(f"{uid} story: line without translation")
        text(jp, "story")
    for question, answer, wrong in story.get("questions", []):
        if answer in wrong or len(wrong) < 2:
            errors.append(f"{uid} story: bad choices for {question}")
    for en, accept in unit.get("talk", []):
        for form in accept:
            text(form, "talk", False)
    if unit.get("prompt"):
        task, example, checks = unit["prompt"]
        text(example, "prompt")


if __name__ == "__main__":
    sys.exit(main("--partial" in sys.argv))
