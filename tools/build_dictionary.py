#!/usr/bin/env python3
"""Turn JMdict into the files the app reads.

    python3 -I tools/build_dictionary.py path/to/JMdict_e.gz

content/dict/common.json    the words marked as common, most frequent first. The app reads pasted
                            text with them and teaches them once the course has run out.
content/dict/NNN.json       every word, split by a hash of how it is written or read, so that
                            looking one up loads one small file.

JMdict belongs to the Electronic Dictionary Research and Development Group and is used under
CC BY-SA 4.0 (https://www.edrdg.org/edrdg/licence.html), which the files written here keep.
Get it from http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz.
"""

import collections
import gzip
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

OUT = pathlib.Path(__file__).resolve().parent.parent / "content" / "dict"
BUCKETS = 256
KANJI = re.compile(r"[\u3400-\u9fff々]")

# Entity texts JMdict expands to, by what is done about them.
EXPLICIT = "X-rated"
NOT_TAUGHT = ("vulgar", "derogatory", "rude or X-rated")
GONE = ("archaic", "obsolete term", "rare term")
USUALLY_KANA = "word usually written using kana alone"
# Forms kept only so that a search finds them, or no longer written.
ODD_FORM = ("search-only", "outdated", "rarely used", "irregular")

# Words fit for a dictionary but not to be put in front of a learner unasked.
NOT_OFFERED = re.compile(
    r"\b(sex|sexual\w*|porn\w*|condom\w*|penis|vagina|genital\w*|testicle\w*|nude|nudity|rape[ds]?|rapist|"
    r"molest\w*|prostitut\w*|brothel|orgasm|masturbat\w*|erection|semen|sperm|slut|whore|bitch|fuck\w*|"
    r"suicide|behead\w*|torture[ds]?|massacre|corpse|nigger|negro|retard\w*|cripple)\b", re.I)


def fnv(key):
    """FNV-1a over UTF-16 units, as hash() in js/util.js."""
    n = 2166136261
    units = key.encode("utf-16-le")
    for i in range(0, len(units), 2):
        n = ((n ^ (units[i] | units[i + 1] << 8)) * 16777619) & 0xFFFFFFFF
    return n


def bucket(key):
    return fnv(key) % BUCKETS


def odd(element, tag):
    return any(word in (inf.text or "") for inf in element.findall(tag) for word in ODD_FORM)


def rank(priorities):
    """Smaller is more common; None when the word carries no mark of being common."""
    bands = [int(p[2:]) for p in priorities if p.startswith("nf")]
    if bands:
        return min(bands)
    if {"ichi1", "news1", "spec1", "gai1"} & priorities:
        return 49
    if {"ichi2", "news2", "spec2", "gai2"} & priorities:
        return 50
    return None


def shorten(senses):
    out = ", ".join(senses[0][:3])
    if len(senses) > 1 and len(out) < 40:
        out += "; " + senses[1][0]
    return out if len(out) <= 90 else out[:88].rsplit(" ", 1)[0] + "…"


def read(entry):
    """(headword, reading, meaning, kanji if usually in kana, spellings, priorities, offer it?) or None."""
    kanji = [k for k in entry.findall("k_ele") if not odd(k, "ke_inf")]
    kana = [r for r in entry.findall("r_ele") if not odd(r, "re_inf")]
    if not kana:
        return None
    senses, misc_all, first_misc = [], set(), None
    for sense in entry.findall("sense"):
        misc = {m.text or "" for m in sense.findall("misc")}
        if any(EXPLICIT in m and "rude" in m for m in misc) or any(g in m for m in misc for g in GONE):
            continue
        glosses = [g.text for g in sense.findall("gloss") if g.text]
        if not glosses:
            continue
        if first_misc is None:
            first_misc = misc
        misc_all |= misc
        senses.append(glosses)
    if not senses:
        return None
    usually_kana = USUALLY_KANA in (first_misc or set())
    writes = [k.findtext("keb") for k in kanji]
    says = [r.findtext("reb") for r in kana]
    head = says[0] if usually_kana or not writes else writes[0]
    # The reading has to belong to the spelling shown.
    reading = says[0]
    for r in kana:
        only = [x.text for x in r.findall("re_restr")]
        if not only or head in only or head == r.findtext("reb"):
            reading = r.findtext("reb")
            break
    priorities = {p.text for k in kanji for p in k.findall("ke_pri")} | {p.text for r in kana for p in r.findall("re_pri")}
    meaning = shorten(senses)
    offer = not any(word in m for m in first_misc for word in NOT_TAUGHT) and not NOT_OFFERED.search(meaning)
    # A word usually written in kana is still met in its kanji.
    also = writes[0] if usually_kana and writes else None
    return head, reading, meaning, also, [*writes, *says], priorities, offer


def main(source):
    index = collections.defaultdict(list)
    common = []
    with gzip.open(source, "rb") as handle:
        for _, element in ET.iterparse(handle):
            if element.tag != "entry":
                continue
            found = read(element)
            element.clear()
            if not found:
                continue
            head, reading, meaning, also, forms, priorities, offer = found
            place = rank(priorities)
            order = place if place is not None else 99
            for key in dict.fromkeys(forms):
                index[key].append((order, len(index[key]), head, reading, meaning))
            if place is not None and offer:
                common.append((place, len(common), head, reading, meaning, also))

    OUT.mkdir(parents=True, exist_ok=True)
    files = collections.defaultdict(dict)
    for key, entries in index.items():
        lines = []
        for _, _, head, reading, meaning in sorted(entries)[:4]:
            lines.append("\t".join(([] if head == key else [head]) + [reading, meaning]))
        files[bucket(key)][key] = "\n".join(lines)

    def write(name, data):
        (OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    for n in range(BUCKETS):
        write(f"{n}.json", files.get(n, {}))
    seen, listed = set(), []
    # Equally common words come in no particular order: JMdict's own is by sound, and words that
    # start alike are the hardest to learn together.
    for _, _, head, reading, meaning, also in sorted(common, key=lambda c: (c[0], fnv(c[2]))):
        if head not in seen:
            seen.add(head)
            listed.append([head, reading, meaning] + ([also] if also else []))
    write("common.json", listed)
    size = sum(p.stat().st_size for p in OUT.glob("*.json"))
    print(f"{len(index)} spellings, {len(listed)} common words, {size / 1e6:.1f} MB")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
