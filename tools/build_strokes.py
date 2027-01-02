#!/usr/bin/env python3
"""Write content/strokes.json: the strokes of every kana and kanji the course teaches.

    python3 -I tools/build_strokes.py path/to/kanjivg/kanji

The folder comes from a KanjiVG release (https://github.com/KanjiVG/kanjivg/releases, the "main"
zip). Each character becomes a list of SVG paths in stroke order, on KanjiVG's 109 x 109 grid,
with coordinates rounded to a tenth. KanjiVG is CC BY-SA 3.0, © Ulrich Apel, and so is the result.
"""
import json
import re
import sys
from pathlib import Path

CONTENT = Path(__file__).resolve().parent.parent / 'content'
KANA = [chr(c) for c in [*range(0x3041, 0x3097), *range(0x30a1, 0x30fb), 0x30fc]]
NUMBER = re.compile(r'-?\d*\.\d+|-?\d+')


def kanji():
    """Every kanji written anywhere in the course."""
    found = set()
    for path in [*CONTENT.glob('units/*.json'), *CONTENT.glob('stage*.json'), *CONTENT.glob('stories/*.json')]:
        found |= set(re.findall(r'[\u4e00-\u9fff々]', path.read_text()))
    return sorted(found)


def tidy(path):
    """Absolute or relative, every number is its own value, so rounding each is safe."""
    def short(match):
        text = f'{round(float(match.group()), 1):g}'
        return re.sub(r'^(-?)0\.', r'\1.', text)
    out = NUMBER.sub(lambda m: ' ' + short(m), path.replace(',', ' '))
    return re.sub(r' (?=-)|(?<=[A-Za-z]) | (?=[A-Za-z])', '', re.sub(r'\s+', ' ', out)).strip()


def main(folder):
    out, missing = {}, []
    for ch in [*KANA, *kanji()]:
        file = Path(folder) / f'{ord(ch):05x}.svg'
        paths = re.findall(r'<path[^>]*\sd="([^"]+)"', file.read_text()) if file.exists() else []
        if paths:
            out[ch] = [tidy(p) for p in paths]
        else:
            missing.append(ch)
    target = CONTENT / 'strokes.json'
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{len(out)} characters, {target.stat().st_size // 1024} KB, without strokes: {"".join(missing) or "none"}')


if __name__ == '__main__':
    main(sys.argv[1])
