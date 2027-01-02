#!/usr/bin/env python3
"""Build stages 3 to 6 and the sentence bank from a local copy of OpenJLPT.

    python3 -I tools/import_openjlpt.py path/to/openjlpt

The dataset (https://github.com/evanclan/OpenJLPT, CC BY-SA 4.0) is only read as data. Stages 0
to 2 are written by hand and stay untouched; anything they already teach is left out here.
"""
import collections
import itertools
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "content"
DATA = Path(sys.argv[1]) / "data" / "json"

KANJI = re.compile(r"[\u3400-\u9fff々]")
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")
PUNCT = set("。、！？!?「」『』（）()・…,.〜～　 \"'：:；;-ー”“")

# stage number -> (unit id prefix, levels, title)
STAGES = {
    3: ("e", ["N5", "N4"], "Everyday life"),
    4: ("m", ["N3"], "Independent"),
    5: ("u", ["N2"], "Upper intermediate"),
    6: ("a", ["N1"], "Advanced"),
}
WORDS_PER_LESSON = 8
LESSONS_PER_UNIT = 5
KANJI_PER_LESSON = 6

# Points of the dataset that the hand-written stages already teach.
TAUGHT_GRAMMAR = {
    "wa", "ga-subject", "o", "ni-time", "ni-destination", "ni-location", "e", "de-place", "de-means",
    "to-and", "to-with", "ya", "mo", "no", "kara-from", "made", "ka-question", "yori",
    "no-hou-ga-yori", "no-naka-de-ga-ichiban", "desu", "de-wa-arimasen-ja-nai", "deshita", "masu",
    "masen", "mashita", "masen-deshita", "tai", "ga-hoshii", "o-kudasai", "te-kudasai",
    "naide-kudasai", "te-mo-ii", "te-iru", "te", "te-kara", "ta-koto-ga-aru", "mae-ni",
    "ga-suki-ga-kirai", "ga-aru-ga-iru", "kara-reason", "ga-but", "mashou", "masen-ka",
    "kore-sore-are-dore", "kono-sono-ano-dono", "koko-soko-asoko-doko", "na-na-adjective", "kute-de",
}

# Open sentence collections hold things that do not belong in a course. Anything matching is
# dropped, whole: better to lose a good sentence than to show a bad one.
BLOCK_EN = re.compile(r"""\b(sex|sexual\w*|sexy|porn\w*|condom\w*|breasts?|boobs?|penis|vagina|genital\w*|testicle\w*|
    naked|nude|nudity|rape[ds]?|raping|rapist|molest\w*|prostitut\w*|brothel|orgasm|masturbat\w*|virgin\w*|
    erection|semen|sperm|lesbian|gay|homosexual|faggot|slut|whore|bitch|bastard|asshole|fuck\w*|shit\w*|
    damn|suicide|suicidal|kill (?:myself|yourself|himself|herself|themselves)|hang (?:myself|himself|herself)|
    behead\w*|torture[ds]?|massacre|slaughter\w*|corpse|nigger|negro|retard\w*|cripple|midget|fatty|
    ugly|stupid|idiot\w*|moron|drop dead|go to hell|die!|crotch|butt|buttocks|panties|underwear|itch\w*)\b""",
    re.I | re.X)
BLOCK_JA = re.compile(
    "アソコ|おっぱい|ちんこ|ちんぽ|まんこ|セックス|コンドーム|ポルノ|レイプ|強姦|痴漢|売春|風俗|裸|全裸|"
    "自殺|首を吊|殺してや|死ね|くたばれ|ブス|デブ|バカ|馬鹿|アホ|阿呆|クソ|糞|キチガイ|気違い|めくら|つんぼ|"
    "びっこ|下着|パンツ|股|尻|勃起|射精|性欲|性交|処女|童貞|あそこが(?:かゆ|痒|いた|痛)")
BLOCK_MISC = {"vulg", "sl", "derog", "X"}
BLOCK_GLOSS = re.compile(r"\b(sex|sexual|penis|vagina|genital|prostitut\w*|vulgar|derogatory)\b", re.I)

# Endings of godan verbs, for recognising conjugated forms.
ROW = {"う": "わいうえお", "く": "かきくけこ", "ぐ": "がぎぐげご", "す": "さしすせそ", "つ": "たちつてと",
       "ぬ": "なにぬねの", "ぶ": "ばびぶべぼ", "む": "まみむめも", "る": "らりるれろ"}
TE = {"う": ("って", "った"), "つ": ("って", "った"), "る": ("って", "った"), "ぬ": ("んで", "んだ"),
      "ぶ": ("んで", "んだ"), "む": ("んで", "んだ"), "く": ("いて", "いた"), "ぐ": ("いで", "いだ"),
      "す": ("して", "した")}

# Grammar words: they carry no vocabulary requirement.
AUX = """は が を に で へ と も の や から まで より ね よ か な わ ぞ ぜ さ し けど けれど けれども ので のに
ば たら なら たり だり など だけ しか くらい ぐらい ほど ばかり こそ さえ でも って ん て で た だ です でした でしょう
だろう だった だって じゃ では ます ました ません ませんでした ましょう まして ない なかった なく なくて ないで なければ
なきゃ たい たく たくて たかった いる います いた いました いない いません いて いれば ある あります ありました あった
あって ありません する します しました した して しない しません しよう し れる れた れて られる られた られて せる せた
させる させた そう そうだ そうです すぎる すぎた ながら よう ようだ ような ように う れば える えた えない ください
くださる くれる くれた くれて もらう もらった あげる あげた おく おいて みる みて しまう しまった ちゃう ちゃった じゃう
くる きた いく いった なる なり なった なって ならない こと もの ところ はず わけ つもり ため とき ほう まま らしい
みたい かもしれない かもしれません この その あの どの これ それ あれ どれ ここ そこ あそこ どこ こう そうして どう
一 二 三 四 五 六 七 八 九 十 百 千 万 円 時 分 人 日 月 年 回 個 本 枚 匹 冊 台 歳 才 階 さん ちゃん くん たち 方 中 上
下 前 後 間 的 お ご 御 ですか でしょうか くれ ください ましたか ませんか なら のです んです""".split()
NAMES = "トム メアリー ジョン メアリ ボブ ケン ビル マイク ジム ナンシー ルーシー ジェーン スミス 花子 太郎".split()
CASE = {"は", "が", "を", "に", "で", "へ", "から", "まで"}
# Endings that only follow a verb. A noun spelled in kana right before one is a wrong reading of
# the sentence: いけ "pond" in いけません, ぶた "pig" in ぶたないで.
VERB_ONLY = ("ます", "ません", "ました", "ましょう", "ない", "なかった", "なくて", "れる", "られる", "せる", "させる", "れば")
# Of those, these are helper phrases: the rest of the sentence was read correctly.
HELPERS = re.compile("(いけ(ない|ません|なかった)|(いき|おり|き|しまい)(ます|ました|ません))")
KANA_ONLY = re.compile(r"[\u3041-\u3096]+")


def load(path):
    data = json.loads((DATA / path).read_text(encoding="utf-8"))
    return data if isinstance(data, list) else next(v for v in data.values() if isinstance(v, list))


def plain(text):
    return MARK.sub(r"\1", text)


def reading_of(text):
    return MARK.sub(r"\2", text)


def hira(text):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)


def clean_markup(text):
    """Only well-formed readings, no markup characters that the app could misread."""
    bare = MARK.sub("", text)
    return not any(c in bare for c in "{}|<>")


def furigana(word, reading):
    """Put the reading above the kanji only: 食べる + たべる -> {食|た}べる."""
    if not KANJI.search(word):
        return word
    parts = re.findall(r"[\u3400-\u9fff々0-9０-９A-Za-zＡ-Ｚヶ]+|[^\u3400-\u9fff々0-9０-９A-Za-zＡ-Ｚヶ]+", word)
    pattern = "".join("(.+?)" if KANJI.search(p) else re.escape(hira(p)) for p in parts)
    match = re.fullmatch(pattern, hira(reading))
    if not match:
        return "{%s|%s}" % (word, reading)
    groups = iter(match.groups())
    return "".join("{%s|%s}" % (p, next(groups)) if KANJI.search(p) else p for p in parts)


def forms(word, pos):
    out = {word}
    if any(p in ("v1", "v1-s") for p in pos) and word.endswith("る"):
        s = word[:-1]
        out |= {s, s + "て", s + "た", s + "ら", s + "れ", s + "よ"}
    if any(p.startswith("v5") for p in pos) and word[-1] in ROW:
        s, e = word[:-1], word[-1]
        out |= {s + c for c in ROW[e]}
        out |= {s + "って", s + "った"} if word.endswith("行く") or word == "いく" else {s + TE[e][0], s + TE[e][1]}
        if e == "う":
            out.add(s + "お")
    if "vk" in pos and word.endswith(("来る", "くる")):
        kanji = word.endswith("来る")
        s = word[:-1] if kanji else word[:-2]
        out |= {s + x for x in (["", "て", "た", "れ"] if kanji else ["こ", "き", "きて", "きた", "くれ"])}
    if any(p.startswith("vs") for p in pos):
        out |= {word + x for x in ("し", "して", "した", "する", "され", "でき")}
    if any(p in ("adj-i", "adj-ix") for p in pos) and word.endswith("い"):
        s = word[:-1]
        out |= {s, s + "く", s + "くて", s + "かった", s + "ければ", s + "さ"}
    # A single hiragana left over from conjugating would match almost anywhere.
    return {f for f in out if f == word or len(f) > 1 or not "ぁ" <= f <= "ん"}


# ---------- what stages 0 to 2 already teach ----------

def core_course():
    index = json.loads((ROOT / "course.json").read_text(encoding="utf-8"))
    words, kanji, stage_of = [], set(), {}
    for number, stage in enumerate(index["stages"]):
        if stage.get("file"):
            continue
        for uid in stage["units"]:
            unit = json.loads((ROOT / "units" / f"{uid}.json").read_text(encoding="utf-8"))
            for lesson in unit["lessons"]:
                for jp, en, *tag in lesson.get("words", []):
                    key = plain(jp) + (f":{tag[0]}" if tag else "")
                    words.append((key, plain(jp), reading_of(jp), en))
                    stage_of[key] = number
                for entry in lesson.get("kanji", []):
                    kanji.add(entry[0])
    return words, kanji, stage_of


def meaning_words(text):
    return {w for w in re.findall(r"[a-z]{3,}", text.lower()) if w not in {"the", "and", "for", "not"}}


def bad_word(row):
    senses = row.get("senses") or []
    first = senses[0] if senses else {}
    return bool(BLOCK_MISC & set(first.get("misc") or [])) or bool(BLOCK_GLOSS.search(", ".join(row["meanings"])))


def gloss(meanings):
    out = ""
    for m in meanings[:3]:
        if out and len(out) + len(m) > 48:
            break
        out = f"{out}, {m}" if out else m
    return out[:80]


def collect_words(core):
    taught_plain = {p for _, p, _, _ in core}
    taught_kana = collections.defaultdict(list)
    for key, p, r, en in core:
        if p == r:
            taught_kana[r].append((key, meaning_words(en)))
    words, seen, dropped, aliases = [], set(), 0, []
    for number, (_, levels, _) in STAGES.items():
        for level in levels:
            for row in load(f"vocab/{level.lower()}.json"):
                word, reading = row["word"].strip(), row["reading"].strip()
                if not word or not reading or any(c in word + reading for c in "{}|<>～〜()（）/;、・ "):
                    dropped += 1
                    continue
                if word in taught_plain:
                    continue
                # Taught in kana, listed here in kanji: remember the kanji spelling.
                same = next((k for k, en in taught_kana.get(reading, []) if en & meaning_words(gloss(row["meanings"]))), None)
                if same:
                    aliases.append((word, row.get("pos") or [], same))
                    continue
                if bad_word(row):
                    dropped += 1
                    continue
                key = word if word not in seen else f"{word}:{reading}"
                if key in seen:
                    continue
                seen.add(key)
                seen.add(word)
                words.append({"key": key, "word": word, "reading": reading, "en": gloss(row["meanings"]),
                              "stage": number, "level": level, "pos": row.get("pos") or [],
                              "kana": "uk" in ((row.get("senses") or [{}])[0].get("misc") or [])})
    print("new words", len(words), "left out", dropped)
    return words, aliases


# ---------- sentences ----------

def lexicon(core, words, aliases):
    lex = {}
    for key, p, r, _ in core:
        pos = []
        # The hand-written words carry no part of speech, so guess from the shape.
        if p.endswith("い") and len(p) > 1:
            pos.append("adj-i")
        if p[-1:] in ROW and p != r:
            pos += ["v5"] + (["v1"] if p.endswith("る") else [])
        for f in forms(p, pos):
            lex.setdefault(f, key)
        for f in forms(r, pos):
            if p == r or len(f) > 2:
                lex.setdefault(f, key)
    for word, pos, key in aliases:
        for f in forms(word, pos):
            lex.setdefault(f, key)
    for w in words:
        for f in forms(w["word"], w["pos"]):
            lex.setdefault(f, w["key"])
    for w in words:
        # Short readings collide with other words, so a word normally written in kanji is only
        # looked for in kana when the reading is long enough to be unmistakable.
        for f in forms(w["reading"], w["pos"]):
            if len(f) > (1 if w["kana"] or w["word"] == w["reading"] else 2):
                lex.setdefault(f, w["key"])
    for a in AUX:
        lex[a] = ""
    for a in NAMES:
        lex.setdefault(a, "")
    return lex


def segment(text, lex, longest):
    """Fewest-pieces split of a sentence into known words. None when something is unknown."""
    n = len(text)
    best = [None] * (n + 1)
    best[0] = (0, [])
    for i in range(n):
        if best[i] is None:
            continue
        cost, path = best[i]
        c = text[i]
        if c in PUNCT or c.isdigit():
            if best[i + 1] is None or cost < best[i + 1][0]:
                best[i + 1] = (cost, path + [c])
            continue
        for j in range(i + 1, min(n, i + longest) + 1):
            token = text[i:j]
            if token not in lex:
                continue
            # Grammar words win ties: です + か, not で + a verb form すか.
            new = cost + (1 if lex[token] == "" else 1.1)
            if best[j] is None or new < best[j][0]:
                best[j] = (new, path + [token])
    return best[n] and best[n][1]


def usable(ja, marked, en):
    return bool(
        marked and en and 3 <= len(ja) <= 44 and len(en) <= 110 and clean_markup(marked)
        and plain(marked) == ja and not KANJI.search(MARK.sub("", marked))
        and not BLOCK_EN.search(en) and not BLOCK_JA.search(ja)
    )


def sentence_rows(lex, longest, stage_of):
    seen, banks, dropped = set(), collections.defaultdict(list), collections.Counter()

    def examples():
        for levels in (["n5"], ["n4"], ["n3"], ["n2"], ["n1"]):
            for row in load(f"vocab/{levels[0]}.json"):
                yield from row.get("examples") or []
            for row in load(f"grammar/{levels[0]}.json"):
                yield from row.get("examples") or []

    for e in examples():
        ja, en = (e.get("ja") or "").strip(), (e.get("en") or "").strip()
        marked = e.get("furigana") or (ja if not KANJI.search(ja) else "")
        if ja in seen:
            continue
        seen.add(ja)
        if BLOCK_EN.search(en) or BLOCK_JA.search(ja):
            dropped["unsuitable"] += 1
            continue
        if not usable(ja, marked, en):
            dropped["no reading or too long"] += 1
            continue
        tokens = segment(ja, lex, longest)
        if tokens is None:
            dropped["unknown words"] += 1
            continue
        needs = sorted({lex[t] for t in tokens if lex.get(t)})
        if not needs:
            continue
        stage = max(2, max(stage_of[k] for k in needs))
        banks[stage].append([marked, en, needs])
    print("sentences kept", sum(map(len, banks.values())), "dropped", dict(dropped))
    return banks


# ---------- grammar ----------

def verbal_keys(core, words):
    """Words that can take a verb or adjective ending."""
    # Hand-written words carry no part of speech: an う-row or い ending may be a verb or adjective.
    keys = {key for key, p, _, _ in core if p[-1:] in ROW or p.endswith("い")}
    return keys | {w["key"] for w in words if any(x.startswith(("v", "adj")) for x in w["pos"])}


def weed(banks, lex, longest, stage_of, verbal):
    """Take out tags, or whole sentences, where a kana noun was read into a verb."""
    out, dropped = collections.defaultdict(list), 0
    for rows in banks.values():
        for marked, en, needs in rows:
            tokens = segment(plain(marked), lex, longest)
            wrong, right, broken = set(), set(), False
            for n, token in enumerate(tokens):
                key = lex.get(token)
                if not key:
                    continue
                rest = "".join(tokens[n:])
                noun = key not in verbal and KANA_ONLY.fullmatch(token) and rest[len(token):].startswith(VERB_ONLY)
                if noun and HELPERS.match(rest):
                    wrong.add(key)
                elif noun:
                    broken = True
                else:
                    right.add(key)
            needs = [k for k in needs if k not in wrong - right]
            if broken or not needs:
                dropped += 1
                continue
            out[max(2, max(stage_of[k] for k in needs))].append([marked, en, needs])
    print("sentences removed as misread", dropped)
    return out


def slice_markup(marked, pieces):
    """Cut a marked sentence at the same places as its plain pieces, never inside a reading."""
    atoms = []  # (plain text, marked text)
    for m in re.finditer(r"\{([^|{}]+)\|([^|{}]+)\}|(.)", marked):
        atoms.append((m.group(1), m.group(0)) if m.group(1) else (m.group(3), m.group(3)))
    out, at = [], 0
    for piece in pieces:
        text, mark = "", ""
        while at < len(atoms) and len(text) < len(piece):
            text += atoms[at][0]
            mark += atoms[at][1]
            at += 1
        if text != piece:
            return None
        out.append(mark)
    return out if at == len(atoms) else None


def build_drill(marked, en, lex, longest):
    """Tiles for putting a sentence in order. Phrases marked by a particle may swap places."""
    ja = plain(marked).rstrip("。.！!？?")
    if "、" in ja or not 6 <= len(ja) <= 28:
        return None
    tokens = segment(ja, lex, longest)
    if not tokens:
        return None
    chunks, current = [], ""
    for n, token in enumerate(tokens):
        current += token
        following = tokens[n + 1] if n + 1 < len(tokens) else ""
        if token in CASE and following not in CASE and following not in {"の", "も"} and following:
            chunks.append(current)
            current = ""
    if current:
        chunks.append(current)
    if not 3 <= len(chunks) <= 6:
        return None
    body = marked[: len(marked) - (len(plain(marked)) - len(ja))] if plain(marked) != ja else marked
    tiles = slice_markup(body, chunks)
    if not tiles or len(set(tiles)) != len(tiles):
        return None
    # Objects, places and means can trade places before the verb. A topic, a subject or a joined
    # pair cannot without changing or breaking the sentence, so only those particles may move.
    idiom = any(re.match(r"(対|つい|つき|よっ|より|関|とっ|わたっ|基づ|応じ|加え|沿っ|際|従|伴|比べ|反し)", plain(t)) for t in tiles)

    def free(tile):
        t = plain(tile)
        return bool(re.search(r"(に|を|へ|で)$", t)) and not re.search(r"(んで|いで)$", t)

    others = [] if idiom else [
        list(p) + [tiles[-1]] for p in itertools.permutations(tiles[:-1])
        if list(p) != tiles[:-1] and all(free(a) for a, c in zip(p, tiles) if a != c)]
    return [tiles, en, others] if others else [tiles, en]


def collect_grammar(lex, longest):
    by_stage = collections.defaultdict(list)
    for number, (_, levels, _) in STAGES.items():
        for level in levels:
            for row in load(f"grammar/{level.lower()}.json"):
                if level == "N5" and row["id"] in TAUGHT_GRAMMAR:
                    continue
                examples = []
                for e in row.get("examples") or []:
                    ja, en = e.get("ja", "").strip(), e.get("en", "").strip()
                    marked = e.get("furigana") or (ja if not KANJI.search(ja) else "")
                    if usable(ja, marked, en):
                        examples.append([marked, en])
                if len(examples) < 2:
                    continue
                pattern = re.sub(r"\s*[（(][^（()）]*[A-Za-z][^（()）]*[)）]", "", row["pattern"]).strip()
                explain = [t for t in (f"How it is formed: {row['formation']}" if row.get("formation") else "",
                                       row.get("notes") or "") if t and clean_markup(t)]
                point = {"id": f"{level.lower()}-{row['id']}", "title": row["meaning"][:90],
                         "pattern": pattern, "explain": explain, "examples": examples}
                builds = [b for b in (build_drill(m, en, lex, longest) for m, en in examples) if b]
                if builds:
                    point["build"] = builds
                by_stage[number].append(point)
    print("grammar points", {k: len(v) for k, v in by_stage.items()})
    return by_stage


# ---------- kanji and units ----------

def collect_kanji(taught):
    out = collections.defaultdict(list)
    for number, (_, levels, _) in STAGES.items():
        for level in levels:
            for row in load(f"kanji/{level.lower()}.json"):
                ch = row["character"]
                if ch in taught or not KANJI.fullmatch(ch):
                    continue
                kun = [k for k in row.get("kunyomi") or [] if not k.startswith("-") and not k.endswith("-")]
                on = [k for k in row.get("onyomi") or [] if not k.startswith("-")]
                meanings = [m for m in row.get("meanings") or [] if not BLOCK_GLOSS.search(m)]
                if not meanings or not (on or kun):
                    continue
                out[number].append({"ch": ch, "en": gloss(meanings), "on": on[:3], "kun": kun[:3],
                                    "freq": row.get("freq") or 9999, "words": row.get("words") or []})
    return out


def kanji_entry(k, words, everything):
    example = next((w for w in words if k["ch"] in w["word"]), None)
    example = example or next((w for w in everything if k["ch"] in w["word"]), None)
    shown = [furigana(example["word"], example["reading"]), example["en"]] if example else None
    return [k["ch"], k["en"], k["on"], k["kun"], "", shown]


def make_units(number, words, kanji, grammar, everything):
    prefix, _, title = STAGES[number]
    size = WORDS_PER_LESSON * LESSONS_PER_UNIT
    groups = [words[i:i + size] for i in range(0, len(words), size)]
    if len(groups) > 1 and len(groups[-1]) < size // 2:
        tail = groups.pop()
        groups[-1] += tail
    count = len(groups)

    # Each character goes with the first unit whose words use it; the rest are spread evenly.
    chosen = [[] for _ in groups]
    cap = -(-len(kanji) // count) + 2
    left = []
    for k in sorted(kanji, key=lambda k: k["freq"]):
        home = next((i for i, g in enumerate(groups)
                     if len(chosen[i]) < cap and any(k["ch"] in w["word"] for w in g)), None)
        (chosen[home] if home is not None else left).append(k)
    for k in left:
        min(chosen, key=len).append(k)

    units, at = [], 0
    for i, group in enumerate(groups):
        lessons = []
        for n in range(0, len(group), WORDS_PER_LESSON):
            part = group[n:n + WORDS_PER_LESSON]
            lessons.append({
                "t": ", ".join(w["en"].split(",")[0] for w in part[:3]),
                "words": [[furigana(w["word"], w["reading"]), w["en"]] + ([w["reading"]] if ":" in w["key"] else [])
                          for w in part],
            })
        take = -(-(len(grammar) - at) // (count - i))
        points = grammar[at:at + take]
        at += take
        for n, point in enumerate(points):
            if n < len(lessons):
                lessons[n].setdefault("grammar", []).append(point)
            else:
                lessons.append({"t": point["pattern"], "grammar": [point]})
        for n in range(0, len(chosen[i]), KANJI_PER_LESSON):
            part = chosen[i][n:n + KANJI_PER_LESSON]
            lessons.insert(min(len(lessons), 2 * (n // KANJI_PER_LESSON) + 1), {
                "t": "Kanji: " + " ".join(k["ch"] for k in part),
                "kanji": [kanji_entry(k, group, everything) for k in part],
            })
        cando = [f"Understand and use {len(group)} more words"]
        if chosen[i]:
            cando.append(f"Read {len(chosen[i])} more kanji")
        if points:
            cando.append("Use " + ", ".join(list(dict.fromkeys(p["pattern"] for p in points))[:3]))
        units.append({"id": f"{prefix}{i + 1:02d}",
                      "title": f"{title} {i + 1}: " + ", ".join(w["en"].split(",")[0] for w in group[:2]),
                      "cando": cando, "lessons": lessons})
    return units


def write(path, value):
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{path.relative_to(ROOT.parent)}  {path.stat().st_size // 1024} KB")


def main():
    core, core_kanji, stage_of = core_course()
    words, aliases = collect_words(core)
    stage_of.update({w["key"]: w["stage"] for w in words})
    lex = lexicon(core, words, aliases)
    longest = max(map(len, lex))
    banks = sentence_rows(lex, longest, stage_of)

    # Words met in many sentences come first: a frequency measure from the bank itself.
    uses = collections.Counter(k for rows in banks.values() for row in rows for k in row[2])
    order = {level: n for n, level in enumerate(["N5", "N4", "N3", "N2", "N1"])}
    words.sort(key=lambda w: (w["stage"], order[w["level"]], -uses[w["key"]], w["reading"]))

    grammar = collect_grammar(lex, longest)
    kanji = collect_kanji(core_kanji)
    for number in STAGES:
        mine = [w for w in words if w["stage"] == number]
        write(ROOT / f"stage{number}.json", {"units": make_units(number, mine, kanji[number], grammar[number], words)})
    for stage, rows in sorted(weed(banks, lex, longest, stage_of, verbal_keys(core, words)).items()):
        rows.sort(key=lambda r: len(plain(r[0])))
        write(ROOT / "sentences" / f"{stage}.json", rows)


main()
