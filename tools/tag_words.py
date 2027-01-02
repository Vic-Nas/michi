"""Check which course words each sentence is filed under, with a Japanese analyser.

    pip install sudachipy sudachidict_core
    python3 tools/tag_words.py            # show what would change
    python3 tools/tag_words.py --write    # change content/sentences

import_openjlpt.py files a sentence under words by spelling alone, so 死体 "corpse" (したい) was
found in 何をしたいですか. Here every word is looked up in the sentence as an analyser reads it, and
by its kanji together with their reading. Words that are not there are taken out, and the word that
really is there is put in. Run this after every import.
"""
import collections
import json
import re
import sys
from pathlib import Path

from sudachipy import Dictionary, SplitMode

ROOT = Path(__file__).resolve().parent.parent / "content"
MARK = re.compile(r"\{([^|{}]+)\|([^|{}]+)\}")
KANJI = re.compile("[\u4e00-\u9fff々]")
SMALL = {"助詞", "助動詞", "補助記号", "接尾辞", "接頭辞", "空白", "記号", "フィラー"}
CHANGES = ("v1", "v5", "iku", "i", "ii")
MASU = dict(zip("うくぐすつぬぶむる", "いきぎしちにびみり"))
VOICED = str.maketrans("がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽっ", "かきくけこさしすせそたちつてとはひふへほはひふへほつ")
# Grammar words the importer leaves out on purpose, and readings the analyser mixes up.
GRAMMAR = set(re.search(r'AUX = """(.*?)"""', (Path(__file__).parent / "import_openjlpt.py").read_text(encoding="utf-8"), re.S)[1].split())
GRAMMAR |= set("""いち に さん よん ご ろく なな はち きゅう じゅう ひゃく せん まん いけ なに なん ひと くださる 為 所 訳 方:ほう 方 うえ
年 円 物 分 語 とる 良い よい やる ゼロ と に がる つく いう 言う 無い 日本 来る 知れる 得る 詰まる 居る もう 係わる 彼 今晩は""".split())
# Words the analyser cuts up or spells another way, which are right wherever their kana stand.
IN_KANA = set("""間も無く 他に 滅多に 何とか 何でも 誰か 共に 如何にも にも拘らず 御覧なさい 何か 何と 何で 一人で 皆さん しっぽ だらけ
つまらない にくい 差し支え やむをえない たまらない 何だか なるべく 絶えず 実に 今晩 世界 お願い おねがいします おちゃ ふたつ ひとつ みっつ よっつ
いつつ おかえり""".split())

# Words in kana that are another word with the same sound. Read one by one.
OTHER = dict(pair.split("=") for pair in """誇り=ほこり 括弧=かっこ 愚か=おろか 猿=さる 鉄片=てっぺん 除く=のぞ 連れる=につれて 詰める=見つめ
取れる=見とれ 加える=くわえ 叶う=どうかなって 向く=オレンジをむ 吹く=体をふ 持てる=もてる物 晴れる=歯茎がはれ 更ける=急にふけ 次ぐ=足をつ
止める=晩とめて 習う=例になら 覚ます=さまさない 計る=はかりの 立つ=たったひとり 流行る=はやってません 降る=しっぽをふ
建てる=たて 閉める=抱きしめ 慣れる=男になれ 返す=かえさないで 置く=ておい 仕舞=しまいが みせ=おみせし""".split())


def plain(text):
    return MARK.sub(r"\1", text)


def hira(text):
    return "".join(chr(ord(c) - 96) if "ァ" <= c <= "ヶ" else c for c in text)


def reading(text):
    return hira(MARK.sub(r"\2", text))


def loose(text):
    return text.translate(VOICED)


TOKENS = Dictionary().create()
Token = collections.namedtuple("Token", "text base norm pos start end")


def tokens(text, mode):
    return [Token(m.surface(), m.dictionary_form(), m.normalized_form(), m.part_of_speech(), m.begin(), m.end())
            for m in TOKENS.tokenize(text, mode)]


_read = {}


def base_reading(word):
    if word not in _read:
        _read[word] = hira("".join(m.reading_form() for m in TOKENS.tokenize(word, SplitMode.C)))
    return _read[word]


class Course:
    def __init__(self):
        self.info, self.stage = {}, {}
        self.by_form, self.by_reading, self.noun_of = (collections.defaultdict(list) for _ in range(3))
        self.phrases = {}
        self.classes = json.loads((ROOT / "classes.json").read_text(encoding="utf-8"))
        for number, unit in units():
            for lesson in unit["lessons"]:
                for word in lesson.get("words", []):
                    self.add(number, word)

    def add(self, number, word):
        text, kana = plain(word[0]), reading(word[0])
        key = text + (":" + word[2] if len(word) > 2 else "")
        self.info[key] = (text, kana)
        self.stage[key] = number
        parts = tokens(text, SplitMode.C)
        for form in {text} | ({parts[0].base, parts[0].norm} if len(parts) == 1 else set()):
            self.by_form[form].append(key)
        if len(parts) > 1:
            self.phrases[key] = text
        self.by_reading[kana].append(key)
        kind = self.classes.get(key)
        if kind == "v1":
            self.noun_of[text[:-1]].append(key)
        elif kind in ("v5", "iku"):
            self.noun_of[text[:-1] + MASU[text[-1]]].append(key)

    def find(self, token, kana, prior):
        """The course word this piece of a sentence is, if any."""
        changes = token.pos[0] in ("動詞", "形容詞")
        found = [k for k in dict.fromkeys(self.by_form.get(token.base, []) + self.by_form.get(token.norm, []))
                 if same(self.info[k][1], kana, changes)]
        if not found and token.pos[0] == "名詞":
            found = self.noun_of.get(token.base, []) + self.noun_of.get(token.norm, [])
        if not found:
            found = [k for k in self.by_reading.get(base_reading(token.base), [])
                     if k in prior and not (KANJI.search(self.info[k][0]) and KANJI.search(token.text))
                     and ((self.classes.get(k) in CHANGES + ("kuru", "suru")) == changes or token.pos[0] in ("副詞", "感動詞", "接続詞"))]
        return min(found, key=lambda k: (k not in prior, self.info[k][0] != token.base, self.stage[k])) if found else None


def units():
    course = json.loads((ROOT / "course.json").read_text(encoding="utf-8"))
    for number, stage in enumerate(course["stages"]):
        rows = (json.loads((ROOT / stage["file"]).read_text(encoding="utf-8"))["units"] if stage.get("file")
                else [json.loads((ROOT / "units" / f"{u}.json").read_text(encoding="utf-8")) for u in stage["units"]])
        for unit in rows:
            yield number, unit


def same(mine, theirs, changes):
    if theirs is None:
        return True
    a, b = loose(mine), loose(theirs)
    n = max(1, len(a) - 1)
    return a == b or (changes and (a[:n] == b[:n] or a in ("くる", "する")))


def groups(marked):
    """Every kanji group of a sentence: from, to, reading."""
    out, at, last = [], 0, 0
    for m in MARK.finditer(marked):
        at += m.start() - last
        out.append((at, at + len(m[1]), hira(m[2])))
        at += len(m[1])
        last = m.end()
    return out


def kana_between(text, marks, start, end):
    """How that stretch is read, or None when it cuts a kanji group in two."""
    out, at = "", start
    for a, b, kana in marks:
        if b <= start or a >= end:
            continue
        if a < start or b > end:
            return None
        out += text[at:a] + kana
        at = b
    return hira(out + text[at:end])


def places(course, key, text, marks):
    """Where the word's own kanji stand in the sentence, read as the word is read."""
    word, kana = course.info[key]
    if course.classes.get(key) in CHANGES and len(word) > 1 and KANJI.search(word[:-1]):
        word, kana = word[:-1], kana[:-1]
    if not KANJI.search(word):
        return []
    out = []
    for m in re.finditer(re.escape(word), text):
        start, end = m.span()
        got = kana_between(text, marks, start, end)
        if got is None:
            # Part of a longer group, 雨 in 大雨: it must begin or end the reading of the group.
            a, b, whole = next(g for g in marks if g[0] < end and g[1] > start and (g[0] < start or g[1] > end))
            good = (loose(whole).startswith(loose(kana)) if a == start else
                    loose(whole).endswith(loose(kana)) if b == end else False)
        else:
            good = loose(got) == loose(kana)
        if good:
            out.append((start, end))
    return out


def tag(course, marked, prior):
    text, marks, said = plain(marked), groups(marked), reading(marked)
    prior = [k for k in prior if k in course.info and not (k in OTHER and OTHER[k] in text)]
    big, small = tokens(text, SplitMode.C), tokens(text, SplitMode.A)
    edges = {t.start for t in small} | {t.end for t in small}
    found, taken, covers = {}, [], []
    for key in prior:
        if key not in course.phrases:
            continue
        word, size = course.phrases[key], None
        at = text.find(word)
        if at >= 0 and at in edges and at + len(word) in edges:
            size = len(word)
        elif at < 0 and word.endswith("する") and word[:-2] in text:
            at, size = text.find(word[:-2]), len(word) - 2
        elif at < 0 and word[-1] in MASU and len(word) > 2 and text.find(word[:-1]) in edges:
            at, size = text.find(word[:-1]), len(word) - 1
        if size:
            found[key] = word
            taken.append((at, at + size))
    for t in big:
        if t.pos[0] in SMALL or t.pos[1] == "数詞" or any(a <= t.start and t.end <= b for a, b in taken):
            continue
        whole = course.find(t, kana_between(text, marks, t.start, t.end), prior)
        pieces = [(t, whole)] if whole else [
            (s, course.find(s, kana_between(text, marks, s.start, s.end), prior)) for s in small
            if s.start >= t.start and s.end <= t.end and s.pos[0] not in SMALL and s.pos[1] != "数詞"]
        for s, key in pieces:
            if key:
                found.setdefault(key, s.text)
                covers.append((s.start, s.end))
    keep = []
    for key in prior:
        inside = [(a, b) for a, b in places(course, key, text, marks)
                  # Inside another word of the course, that word is the one meant: 国 in 中国.
                  if course.classes.get(key) in CHANGES or not any(x <= a and b <= y and y - x > b - a for x, y in covers)]
        # A word the course still writes in kana, standing alone in kanji: なん for 何.
        alone = any(kana == key and not any(x <= a and b <= y and y - x > b - a for x, y in covers) for a, b, kana in marks)
        if key in found or inside or alone or (key in IN_KANA and stem(course, key) in said):
            keep.append(key)
    new = [k for k in found if k not in prior and k not in GRAMMAR and k not in OTHER and course.info[k][0] not in GRAMMAR and course.stage[k] > 0]
    return keep + new


def stem(course, key):
    kana = course.info[key][1]
    return kana[:-1] if kana.endswith("い") else kana


def main():
    course = Course()
    banks, gone, came, rows = collections.defaultdict(list), collections.Counter(), collections.Counter(), 0
    for path in sorted((ROOT / "sentences").glob("*.json")):
        for marked, en, prior in json.loads(path.read_text(encoding="utf-8")):
            now = tag(course, marked, prior)
            gone.update(set(prior) - set(now))
            came.update(set(now) - set(prior))
            rows += 1
            if now:
                banks[max(2, max(course.stage[k] for k in now))].append([marked, en, sorted(now)])
            else:
                print("no course word left in", plain(marked))
    print(rows, "sentences,", sum(gone.values()), "wrong tags taken out,", sum(came.values()), "put in")
    if "--write" in sys.argv:
        for stage, out in banks.items():
            out.sort(key=lambda row: len(plain(row[0])))
            (ROOT / "sentences" / f"{stage}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return gone, came


if __name__ == "__main__":
    main()
