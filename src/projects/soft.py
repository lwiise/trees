"""Writes data/soft.json: a tiny blurred copy of every region photo and of the photos of the goal. The page shows it until
the photo itself is there. Run it again after a photo in public/projects/assets/opening or .../ending has changed (needs Python with Pillow):

    python src/projects/soft.py
"""
import base64, io, json
from pathlib import Path
from PIL import Image, ImageFilter

here = Path(__file__).parent
photos = here / '../../public/projects/assets/opening'


def soft(name, width):
    photo = Image.open(photos / f'{name}.webp').convert('RGBA')
    size = (width, round(width * photo.height / photo.width))
    # the cut-away sky must not darken the ridge: colours are weighted with how solid they are
    small = photo.convert('RGBa').resize(size, Image.BOX).filter(ImageFilter.GaussianBlur(1.5)).convert('RGBA')
    # no hard edge at the top
    solid = small.getchannel('A')
    for y, part in enumerate((0, .35, .7)):
        solid.paste(solid.crop((0, y, width, y + 1)).point(lambda v: round(v * part)), (0, y))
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


views = json.loads((here / 'data/views.json').read_text(encoding='utf-8'))
found = {name: [soft(name, 60), soft(f'{name}-phone', 40)] for name in views if '-' in name}
found['goal'] = [plain('nursery', 60), plain('one', 72, 14), plain('one-phone', 48, 8)]
(here / 'data/soft.json').write_text('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in found.items()) + '\n}\n', encoding='utf-8', newline='\n')
print(len(found) - 1, 'photos and the goal,', sum(len(x) for v in found.values() for x in v), 'characters')
