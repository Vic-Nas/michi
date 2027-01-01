"""Draw the app icons and the link preview image. Needs Pillow and a Noto CJK font."""
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RED, PAPER = (179, 64, 42), (250, 247, 242)


def font(pattern, size):
    path = subprocess.check_output(["fc-match", "-f", "%{file}", pattern], text=True)
    return ImageFont.truetype(path, size)


def centred(draw, box, text, f, fill):
    left, top, right, bottom = draw.textbbox((0, 0), text, font=f)
    x0, y0, x1, y1 = box
    draw.text((x0 + (x1 - x0 - (right - left)) / 2 - left, y0 + (y1 - y0 - (bottom - top)) / 2 - top), text, font=f, fill=fill)


def icon(size):
    img = Image.new("RGB", (size, size), RED)
    centred(ImageDraw.Draw(img), (0, 0, size, size), "道", font("Noto Serif CJK JP:bold", int(size * 0.62)), PAPER)
    return img


def share():
    img = Image.new("RGB", (1200, 630), PAPER)
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle((80, 115, 480, 515), radius=60, fill=RED)
    centred(draw, (80, 115, 480, 515), "道", font("Noto Serif CJK JP:bold", 260), PAPER)
    ink = (34, 31, 28)
    draw.text((550, 170), "Michi", font=font("Noto Sans:bold", 130), fill=ink)
    small = font("Noto Sans", 44)
    for i, line in enumerate(["Japanese from the first sound", "to reading, listening,", "speaking and writing."]):
        draw.text((555, 340 + i * 62), line, font=small, fill=(107, 99, 91))
    return img


out = ROOT / "icons"
out.mkdir(exist_ok=True)
for n in (180, 192, 512):
    icon(n).save(out / f"icon-{n}.png", optimize=True)
share().save(out / "share.png", optimize=True)
