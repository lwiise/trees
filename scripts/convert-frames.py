# PNG captures from capture-frames.cjs -> WebP frames for the fallback sequence.
# Needs Pillow.
#
# usage: python3 scripts/convert-frames.py <png dir> <out dir> [quality] [width height]
import glob
import os
import sys

from PIL import Image

src = sys.argv[1]
dst = sys.argv[2]
quality = int(sys.argv[3]) if len(sys.argv) > 3 else 76
os.makedirs(dst, exist_ok=True)

total = 0
for f in sorted(glob.glob(os.path.join(src, "f*.png"))):
    out = os.path.join(dst, os.path.basename(f)[:-4] + ".webp")
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(f):
        total += os.path.getsize(out)
        continue
    im = Image.open(f).convert("RGB")
    if len(sys.argv) > 5:
        im = im.resize((int(sys.argv[4]), int(sys.argv[5])), Image.LANCZOS)
    im.save(out, "WEBP", quality=quality, method=5)
    total += os.path.getsize(out)

print("frames", len(glob.glob(os.path.join(dst, "*.webp"))), "total MB", round(total / 1e6, 2))
