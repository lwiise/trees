# Puts a new photo in place of a stand-in, cropped to the same shape and saved at every size the pages need.
#
#   python src/projects/photo.py                                   lists the photos and their shapes
#   python src/projects/photo.py "C:/Pictures/new photo.jpg" river
#   python src/projects/photo.py "C:/Pictures/new photo.jpg" river 0.5 0.3
#
# The two numbers say which point of the photo stays in the middle: across, then down, from 0 to 1.
# Run it in the main folder of the repository. Needs Python with Pillow 11.3 or newer:  pip install --upgrade pillow
import base64
import io
import json
import os
import sys

from PIL import Image, ImageOps

here = os.path.dirname(os.path.abspath(__file__))
photos = os.path.join(here, "..", "..", "public", "projects", "assets", "photos")
index = os.path.join(here, "data", "photos.json")
with open(index, encoding="utf-8") as f:
    sizes = json.load(f)


def widths(name):
    if name == "hero":
        return (1280, 1920, 2400)
    if name.endswith("-phone"):
        return (700, 1100)
    return (960, 1600, 2400) if name in ("forest", "lake", "terraces") else (480, 960, 1500)


def preview(picture):
    """Sixteen pixels wide, written into the page itself: a soft picture that shows until the photo has loaded."""
    small, data = picture.resize((16, max(4, round(16 * picture.height / picture.width))), Image.LANCZOS), io.BytesIO()
    small.save(data, "WEBP", quality=35, method=6)
    return base64.b64encode(data.getvalue()).decode()


if len(sys.argv) < 3 or sys.argv[2] not in sizes:
    if len(sys.argv) > 1:
        print(f'There is no photo called "{sys.argv[2]}".' if len(sys.argv) > 2 else "Say which photo to replace, by its name in this list.", "\n")
    print("Photos on the pages (width to height):")
    for name, entry in sizes.items():
        w, h = entry["sizes"][-1]
        print(f"  {name:14} {w / h:.2f} to 1")
    sys.exit(0 if len(sys.argv) == 1 else 1)

source, name = sys.argv[1], sys.argv[2]
across, down = (float(v) for v in (sys.argv[3:5] if len(sys.argv) >= 5 else (0.5, 0.5)))
picture = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
w, h = sizes[name]["sizes"][-1]
picture = ImageOps.fit(picture, (min(picture.width, round(picture.height * w / h)), min(picture.height, round(picture.width * h / w))), centering=(across, down))

old = {f"{name}-{a}.avif" for a, _ in sizes[name]["sizes"]}
made = []
for width in widths(name):
    width = min(width, picture.width)
    if made and made[-1][0] == width:
        break
    size = (width, round(picture.height * width / picture.width))
    picture.resize(size, Image.LANCZOS).save(os.path.join(photos, f"{name}-{width}.avif"), quality=50 if width < 1500 else 44, speed=6)
    made.append(list(size))
if not name.endswith("-phone"):  # for the few browsers without AVIF
    fallback = [s for s in made if s[0] <= 1300][-1:] or made[:1]
    picture.resize(tuple(fallback[0]), Image.LANCZOS).save(os.path.join(photos, f"{name}.webp"), quality=64, method=4)
sizes[name] = {"sizes": made, "preview": preview(picture)}
with open(index, "w", encoding="utf-8", newline="\n") as f:
    json.dump(sizes, f, indent=1)
for left in old - {f"{name}-{a}.avif" for a, _ in made}:
    os.remove(os.path.join(photos, left))

print(f"{name}: " + ", ".join(f"{a} x {b}" for a, b in made))
if made[-1][0] < widths(name)[-1]:
    print(f"The photo is smaller than ideal: {widths(name)[-1]} pixels wide after the crop would be sharp on every screen.")
if f"{name}-phone" in sizes:
    print(f"Phones show {name}-phone in this place: replace that one as well.")
print("Next: in src/projects/content.mjs set standIn to false for this photo and correct its description, then run  npm run projects")
