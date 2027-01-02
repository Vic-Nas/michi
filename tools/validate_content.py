"""Check the course for the mistakes that would confuse a learner or break the app.

The central rule: a unit may only show kana that have been taught by then, and kanji either
taught by then or written with a reading.
"""
import json
import re
import sys
from pathlib import Path

import stamp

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


def check_strokes(ids):
    """Every character the course has people write needs its drawing."""
    drawn = json.loads((ROOT / "strokes.json").read_text())
    for name in ids:
        if name.startswith("k:") and any(c not in drawn for c in name[2:]):
            errors.append(f"{name}: no stroke drawing")


def main(only_existing=False):
    index = json.loads((ROOT / "course.json").read_text())
    taught, kanji, ids = set(), set(), {}
    counts = {"kana": 0, "words": 0, "kanji": 0, "grammar": 0, "units": 0, "stories": 0}
    for stage in index["stages"]:
        if stage.get("file"):
            check_stage_file(stage["file"], ids, counts)
            check_stories(stage["file"], counts)
            continue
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
            counts["stories"] += 1
            check_unit(uid, unit, taught, kanji, ids, counts)
    check_sentences(ids)
    check_side(index, counts)
    check_strokes(ids)
    if not stamp.current():
        errors.append("sw.js is out of date: run tools/stamp.py")
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("ERROR:", e)
    print(counts, f"{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


def check_side(index, counts):
    """The longer stories: a known unit to open after, and well formed lines and questions."""
    units = set()
    for stage in index["stages"]:
        if stage.get("file"):
            units |= {u["id"] for u in json.loads((ROOT / stage["file"]).read_text())["units"]}
        else:
            units |= set(stage["units"])
    seen = set()
    counts["longer stories"] = 0
    for path in sorted((ROOT / "side").glob("*.json")):
        for story in json.loads(path.read_text()):
            sid = story.get("id")
            counts["longer stories"] += 1
            if not sid or sid in seen:
                errors.append(f"{path.name}: missing or repeated id {sid}")
            seen.add(sid)
            if story.get("after") not in units:
                errors.append(f"{sid}: opens after an unknown unit")
            if not story.get("title") or len(story.get("lines", [])) < 20:
                errors.append(f"{sid}: no title or too short")
            for _, jp, en in story.get("lines", []):
                check_marked(jp, sid)
                if not en:
                    errors.append(f"{sid}: a line has no translation")
            for question, right, wrong in story.get("questions", []):
                if not question or not right or right in wrong or len(set(wrong)) != len(wrong):
                    errors.append(f"{sid}: bad question {question}")


def check_marked(s, where):
    """Generated content: readings well formed, and no kanji left without one."""
    bare = MARK.sub("", s)
    if any(c in bare for c in "{}|"):
        errors.append(f"{where}: broken furigana in {s}")
    if KANJI.search(bare):
        errors.append(f"{where}: kanji without reading in {s}")


def check_prose(unit):
    """English that quotes Japanese: patterns, explanations, notes, titles and questions."""
    quoted = [*unit.get("cando", []), *((unit.get("prompt") or ["", "", []])[2])]
    for question, answer, wrong in (unit.get("story") or {}).get("questions", []):
        quoted += [question, answer, *wrong]
    for lesson in unit["lessons"]:
        # A lesson on kanji is named after the characters it teaches.
        quoted += [*lesson.get("notes", []), *([] if lesson["t"].startswith("Kanji:") else [lesson["t"]])]
        quoted += [word[1] for word in lesson.get("words", [])]
        for g in lesson.get("grammar", []):
            quoted += [g.get("pattern", ""), g.get("title", ""), *g.get("explain", [])]
    for s in quoted:
        check_marked(s, unit["id"])


def check_stage_file(name, ids, counts):
    for unit in json.loads((ROOT / name).read_text())["units"]:
        uid = unit["id"]
        check_prose(unit)
        counts["units"] += 1
        for lesson in unit["lessons"]:
            found = []
            for jp, en, *tag in lesson.get("words", []):
                found.append(f"w:{plain(jp)}" + (f":{tag[0]}" if tag else ""))
                check_marked(jp, uid)
                counts["words"] += 1
                if not en:
                    errors.append(f"{uid}: {jp} has no meaning")
            for ch, en, on, kun, _, example in lesson.get("kanji", []):
                found.append(f"j:{ch}")
                counts["kanji"] += 1
                if not en or not (on or kun):
                    errors.append(f"{uid}: incomplete kanji {ch}")
                if example:
                    check_marked(example[0], uid)
            for g in lesson.get("grammar", []):
                found.append(f"g:{g['id']}")
                counts["grammar"] += 1
                if not g.get("title") or not g.get("pattern") or len(g.get("examples", [])) < 2:
                    errors.append(f"{uid} {g['id']}: incomplete")
                for jp, _ in g.get("examples", []):
                    check_marked(jp, g["id"])
                for chunks, en, *alt in g.get("build", []):
                    for other in (alt[0] if alt else []):
                        if sorted(other) != sorted(chunks):
                            errors.append(f"{uid} {g['id']}: alternative uses other tiles {other}")
            for i in found:
                if i in ids:
                    errors.append(f"{uid}: {i} already taught in {ids[i]}")
                ids[i] = uid


# The drawn places a story can happen in (js/art.js).
SCENES = {"attic", "cafe", "cherry", "classroom", "festival", "house", "library", "music", "park", "pond", "ramen", "room", "sea", "station", "street", "sushi", "tea", "temple"}


def check_stories(name, counts):
    stories = json.loads((ROOT / "stories" / name).read_text())
    units = [u["id"] for u in json.loads((ROOT / name).read_text())["units"]]
    for uid in units:
        story = stories.get(uid)
        if not story:
            errors.append(f"{uid}: no story")
            continue
        counts["stories"] += 1
        if story.get("scene") not in SCENES or story.get("time") not in ("day", "evening", "night", "rain") or not story.get("title"):
            errors.append(f"{uid}: story has no title or an unknown scene")
        for who, jp, en in story.get("lines", []):
            check_marked(jp, f"{uid} story")
            if not who or not en:
                errors.append(f"{uid}: story line without speaker or translation: {jp}")
        if len(story.get("lines", [])) < 6:
            errors.append(f"{uid}: story too short")
        for question, answer, wrong in story.get("questions", []):
            if len(wrong) != 2 or answer in wrong:
                errors.append(f"{uid}: bad choices for {question}")
        if len(story.get("questions", [])) != 3:
            errors.append(f"{uid}: needs three questions")
    for uid in stories:
        if uid not in units:
            errors.append(f"{uid}: story for a unit that does not exist")


def check_sentences(ids):
    for path in sorted((ROOT / "sentences").glob("*.json")):
        for marked, en, needs in json.loads(path.read_text()):
            check_marked(marked, path.name)
            missing = [k for k in needs if f"w:{k}" not in ids]
            if not en or missing:
                errors.append(f"{path.name}: {marked} needs unknown {missing}")


def check_unit(uid, unit, taught, kanji, ids, counts):
    for key in ("id", "title", "cando", "lessons", "story", "talk", "prompt"):
        if not unit.get(key):
            errors.append(f"{uid}: no {key}")
    if unit.get("id") != uid:
        errors.append(f"{uid}: id says {unit.get('id')}")
    taught.update(unit.get("also", ""))
    check_prose(unit)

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
