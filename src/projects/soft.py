"""Writes data/soft.json: a tiny blurred copy of every photo. The page shows it until the photo itself is there, so no place is
ever empty. Run it again after a photo in public/projects/assets has changed (needs Python with Pillow):

    python src/projects/soft.py
"""
import base64, io, json
from pathlib import Path
from PIL import Image, ImageFilter

here = Path(__file__).parent
photos = here.resolve().parent.parent / 'public/projects/assets/opening'


def soft(name, width, melt=(0, .35, .7), sides=0):
    photo = Image.open(photos / f'{name}.webp').convert('RGBA')
    size = (width, round(width * photo.height / photo.width))
    # the cut-away sky must not darken the ridge: colours are weighted with how solid they are
    small = photo.convert('RGBa').resize(size, Image.BOX).filter(ImageFilter.GaussianBlur(1.5)).convert('RGBA')
    # no hard edge at the top
    solid = small.getchannel('A')
    for y, part in enumerate(melt):
        solid.paste(solid.crop((0, y, width, y + 1)).point(lambda v: round(v * part)), (0, y))
    for x in range(sides):  # and none at the sides
        for at in (x, width - 1 - x):
            solid.paste(solid.crop((at, 0, at + 1, size[1])).point(lambda v: round(v * x / sides)), (at, 0))
    small.putalpha(solid)
    file = io.BytesIO()
    small.save(file, 'WEBP', quality=82, alpha_quality=100, method=6)
    return base64.b64encode(file.getvalue()).decode()



def plain(name, width, melt=0):
    photo = Image.open(photos / '../ending' / f'{name}.webp').convert('RGB')
    small = photo.resize((width, round(width * photo.height / photo.width)), Image.BOX).filter(ImageFilter.GaussianBlur(.8))
    if melt:  # it lies on the soft ground without a hard edge
        w, h = small.size
        solid = Image.new('L', (w, h))
        solid.putdata([round(255 * min(1, (min(x, y, w - 1 - x, h - 1 - y)) / melt)) for y in range(h) for x in range(w)])
        small.putalpha(solid)
    file = io.BytesIO()
    small.save(file, 'WEBP', quality=80, alpha_quality=60, method=6)
    return base64.b64encode(file.getvalue()).decode()


def tiny(file, width):
    # a photo with its ground cut away stands on the blue-grey of its section (--water in site.css)
    photo = Image.open(file).convert('RGBA')
    photo = Image.alpha_composite(Image.new('RGBA', photo.size, '#c5d1d6'), photo).convert('RGB')
    small = photo.resize((width, max(1, round(width * photo.height / photo.width))), Image.BOX).filter(ImageFilter.GaussianBlur(.6))
    data = io.BytesIO()
    small.save(data, 'WEBP', quality=60, method=6)
    return base64.b64encode(data.getvalue()).decode()


views = json.loads((here / 'data/views.json').read_text(encoding='utf-8'))
found = {name: [soft(name, 60), soft(f'{name}-phone', 40)] for name in views if '-' in name}
for name in ('morocco', 'morocco-village', 'indonesia'):
    found[name] = [soft(name, 72, ()), soft(f'{name}-phone', 48, ())]
# the page of a region, and the last photos of the projects page
for file in sorted(photos.parent.glob('*/*.webp')):
    if file.parent.name not in ('opening', 'photos') and not file.stem.startswith('rings') and not file.stem.endswith(('-small', 'edge', 'edge-tall')) and file.parent.name + '/' + file.stem != 'ending/hands':
        found[f'{file.parent.name}/{file.stem}'] = [tiny(file, 14 if file.stem.endswith(('tall', 'phone')) else 24)]
found['ending/hands'] = [soft('../ending/hands', 40, (0, .35, .7), 4)]
found['goal'] = [plain('nursery', 60), plain('one', 72, 14), plain('one-phone', 48, 8)]
(here / 'data/soft.json').write_text('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in found.items()) + '\n}\n', encoding='utf-8', newline='\n')
print(len(found), 'photos,', sum(len(x) for v in found.values() for x in v), 'characters')
