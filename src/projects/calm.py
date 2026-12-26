"""Calms the stand-in photos of Morocco: less colour, and no pink or purple. Run once on a new photo (needs Pillow), then soft.py and lighter.py:

    python src/projects/calm.py palms valley
"""
import colorsys, sys
from pathlib import Path
from PIL import Image, ImageFilter

cards = Path(__file__).resolve().parent.parent.parent / 'public/projects/assets/cards'
part = lambda a, b, x: max(0, min(1, (x - a) / (b - a)))


def tone(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    h *= 360
    light = .2126 * r + .7152 * g + .0722 * b
    cold = part(222, 250, h) * part(358, 345, h)                                     # purple and pink
    pale = (part(352, 358, h) if h > 180 else part(38, 24, h)) * part(.42, .27, s) * part(.62, .74, v)  # an evening sky
    grey = max(cold, pale)
    red = part(24, 12, abs((h - 8 + 180) % 360 - 180)) * part(.5, .7, s)             # red earth: closer to brown
    keep = .74 - .14 * red
    return tuple(max(0, min(1, (light + (c - light) * keep) * (1 - grey) + light * t * grey)) for c, t in zip((r, g, b), (.965, 1.005, 1.03)))


table = ImageFilter.Color3DLUT.generate(49, tone)
for name in sys.argv[1:]:
    for file in (cards / f'{name}.webp', cards / f'{name}-small.webp'):
        Image.open(file).convert('RGB').filter(table).save(file, quality=84, method=6)
