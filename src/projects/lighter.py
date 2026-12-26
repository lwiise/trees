"""Writes the lighter AVIF version of the photos of the project pages, next to their WebP. Browsers that cannot read AVIF take the WebP.
Run it after a photo in public/projects/assets/opening, .../ending or a region's folder is new or has changed (needs Pillow 11.3 or newer):

    python src/projects/lighter.py            what has no AVIF yet
    python src/projects/lighter.py barbet     files with this word in their name, also when they have one
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parent.parent.parent / 'public/projects/assets'
word = sys.argv[1] if len(sys.argv) > 1 else ''


def one(file):
    to = file.with_suffix('.avif')
    if to.exists() and not word:
        return None
    photo = Image.open(file)
    photo.load()
    # soft pictures show a loss first, so they get a little more
    photo.save(to, 'AVIF', quality=60 if file.stem.startswith(('one', 'nursery', 'hands')) else 53, speed=6, subsampling='4:2:0', max_threads=1)
    before, after = file.stat().st_size, to.stat().st_size
    if after > .9 * before:
        to.unlink()
    return f'{file.relative_to(assets).as_posix()} {before // 1024} -> {after // 1024} KB' + (' (not kept)' if after > .9 * before else '')


files = [f for f in sorted(assets.glob('*/*.webp')) if f.parent.name != 'photos' and not f.name.startswith('rings') and word in f.name and 'edge' not in f.name and 'under' not in f.name]
with ThreadPoolExecutor(3) as pool:
    for line in pool.map(one, files):
        if line:
            print(line, flush=True)
