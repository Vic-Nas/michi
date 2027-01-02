#!/usr/bin/env python3
"""Name the offline copy in sw.js after the files it holds, so that phones notice a new version.

    python3 tools/stamp.py          write the name
    python3 tools/stamp.py --check  only say whether it is right

Run it last, after any change to a file the app serves. tools/validate_content.py checks it too.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINE = re.compile(r"const CACHE = 'michi-[^']*';")


def name():
    worker = LINE.sub('', (ROOT / 'sw.js').read_text())
    digest = hashlib.sha256(worker.encode())
    files = [ROOT / f for f in ('index.html', 'admin.html', 'manifest.webmanifest')]
    for folder in ('js', 'css', 'icons', 'content'):
        files += (ROOT / folder).rglob('*.*')
    for path in sorted(files):
        where = path.relative_to(ROOT).as_posix()
        # The dictionary has a cache of its own; the tests are not part of the app.
        if where == 'js/tests.js' or (where.startswith('content/dict/') and path.name != 'common.json'):
            continue
        digest.update(where.encode() + b'\0' + path.read_bytes())
    return f"const CACHE = 'michi-{digest.hexdigest()[:10]}';"


def current():
    return name() in (ROOT / 'sw.js').read_text()


if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(0 if current() else 'sw.js is out of date: run tools/stamp.py')
    sw = ROOT / 'sw.js'
    sw.write_text(LINE.sub(name(), sw.read_text(), count=1))
    print(name())
