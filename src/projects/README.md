# The project pages

- `/projects/`: all projects, Morocco with six regions and Indonesia with three
- `/projects/indonesia/jambi/`: one region in Indonesia, and the template for all the others

They are plain HTML pages, without React or other libraries. The styles stand in the page itself (`build.mjs` puts them there from
`public/projects/assets/css`), so nothing has to be waited for before the first picture. `build.mjs` writes them into `public/projects`. The finished HTML is not kept in git: `npm run dev` and
`npm run build` write it first, so a changed text is online after the next push.

The projects page has two parts, each with a stylesheet and a script of its own:

- The lands: the opening, then one region after the other (`public/projects/assets/css/opening.css` and
  `src/projects/opening.js`, which `build.mjs` puts into the page)
- The end: the goal, the founding hadith and the footer (`public/projects/assets/css/ending.css` and
  `public/projects/assets/js/ending.js`)

## Changing things

Every word, number and photo is in `content.mjs`. Change it there, never in the HTML files. While `npm run dev` is
running, write the pages again with the line below, then reload the browser.

```bash
npm run projects
```

If something is wrong, for example a figure without a date, the build stops and says what to correct.

| You want to | Do this in `content.mjs` |
|---|---|
| Put in a final text | Replace `todo('...')` with `'...'`. The dotted line goes away. |
| Name a region on the projects page | Add `name: '...'` to its `view`, next to the short `line` |
| Change the goal | `site.goal` |
| Hide all labels and dotted lines for a presentation | `showMarks = false` |
| Add a region page | Give the region a `slug` in the country list, then copy the `'indonesia/jambi'` entry under its own name, for example `'indonesia/region-02'`. Change `title` and `description` too. For a region in Morocco set `map: null` until its outline is there. The card becomes a link by itself. |
| Put in a real figure | `{ label: 'Trees planted', value: 12500, asOf: 'March 2027' }` |
| Put in prices | Set `currency`, for example `'USD'`, then a `price` for each species |
| Use the real place on the map | Set `province` and `areas`, then `example: false` |

To replace a photo (needs Python with Pillow 11.3 or newer):

```bash
python src/projects/photo.py "C:/Pictures/new photo.jpg" river
```

It crops the photo to the right shape and makes all the sizes. Without anything after `photo.py` it lists the names.
`hero`, `lake` and `forest` have a second version for phones: replace `hero-phone`, `lake-phone` and `forest-phone` too.
Afterwards correct the description of that photo in `content.mjs` and set `standIn: false`.

The photos of the lands are different: their sky is cut away, so that the country's name can stand behind the ridge. Every
region has one for wide windows and one for tall ones (`public/projects/assets/opening`), named in the region's `view`.
`data/views.json` holds what the page must know about each of them. `cuts` is one line for the wide and one for the tall
photo: width divided by height, how far down the ridge begins (0 to 1), and which part from left to right stays in view.
`outline` is the ridge of the tall photo, 17 heights from left to right in thousandths. `at` says how far the photo is
pushed up, and `tone` is the colour under it. A new photo needs new values there. After that run `python src/projects/soft.py`:
it writes `data/soft.json`, the tiny blurred copies that are shown until the photos are there. The two opening photos also exist
in a 2160 px size, and Morocco's village is a layer of its own (`morocco-village`), so that it can move in front
of the valley. The skies are colour gradients in `opening.css` (`.view-sky`): keep them deep behind the white words, at
least 3 : 1, and let only the ridge glow.

Run `soft.py` as well after changing the photos of the goal (`nursery`, `one`). The photos of the last part are in `public/projects/assets/ending`. `nursery.webp` repeats without a seam: its left edge
fits its right edge, its top fits its bottom. `one.webp` is a finer print of the one seedling in its middle.

## Fast, and never an empty place

- **Every address has a mark** (`?v=...`), made from the content of all files. Browsers keep the files for a year
  (`public/_headers`), and a changed file still arrives at once, because the mark changes with it. Write addresses in `build.mjs`
  and `region.mjs` as usual: the mark is added by itself. Scripts take it from `<html data-v>`.
- **Lighter photos:** after adding or changing a photo run `python src/projects/lighter.py [part of the name]`. It writes an
  `.avif` next to each `.webp`, about a third lighter with the same look, and keeps it only when it is clearly smaller. The page
  offers it by itself. To make one again, delete the old `.avif` first.
- **Blurred copies:** then run `python src/projects/soft.py`. It writes `data/soft.json`, a tiny blurred copy of every photo, which
  stands in the page until the photo is there.
- **Lost files:** `again.js` asks again for a photo that did not come, first quickly, then more slowly, and when the phone is
  online again. Films and the two scripts do the same. If `region.js` never comes, the page is shown plain, with everything on it.
- `fonts/manrope-digits.woff2` holds only the digits, for the big number of the goal.

## What is not real yet

- **Photos on the projects page.** All six of Morocco and the first one of Indonesia are placeholders.
- **Texts.** Apart from the two hadith and the names of the places, the words on both pages were written for this sample.
- **Photos on the region page.** The films and most photos were supplied for this website. The bird, the rambutan and the macaque
  behind the hadith, and the siamang, the barbet, the simpai and the butterfly in the gallery are by others: see `credits` in the
  region file.
- **Names of the regions.** Only Jambi and Bengkulu have one, and both still have to be confirmed.
- **The goal.** One goal for both countries, or one for each: still open.
- **Text with a dotted line under it.** It says what belongs there.
- **The place on the map.** Province and village are real. The exact planting areas inside the village are still to come.
- **Morocco's map.** Still to come.
- **The cart.** It only counts, in the open browser tab. Nothing is sent and nothing is charged.

The two hadith are exactly as supplied. The home page shows another translation of the first one: settle on one wording
before launch.

## Good to know

- The menu copies the glass pill of the home page (`.tpi-nav` in `src/app/(tpi)/tpi.css`, texts in
  `src/lib/tpi-brand.ts`). After a change there, change it here too: `menu` in `content.mjs`, `.menu` in `site.css`.
  The projects page already shows it in the new, rounder style (`opening.css`).
- The script looks for the same class names as the stylesheet. Rename a class in both files, or in neither.
- With reduced motion switched on, or without JavaScript, everything is shown in a plain, readable order.
- Remove the `robots` line in `build.mjs` when search engines may list the pages.

## Where the parts come from

- Logo, icons, colours and pattern: the Then Plant It brand files
- Projects page, supplied for this website: Jambi, Bengkulu, the seedlings, the hands and the people walking home
- Projects page, placeholders under the Unsplash or Pexels licence, all recoloured, sky cut away: Morocco 1
  unsplash.com/photos/i-P1lmY_e1w, 2 unsplash.com/photos/qV_R0_JGMGo, 3 pexels.com/photo/33722291,
  4 unsplash.com/photos/JCGDd-IRFpM, 5 pexels.com/photo/37538524, 6 unsplash.com/photos/E6QT35zL4UM,
  Indonesia 1 unsplash.com/photos/unogQeShuqA
- Films and photos of the region page: supplied for this website, except those listed under `credits` in the region file, with
  their authors and licences
- Manrope, and Noto Naskh Arabic for the sign ﷺ: SIL Open Font License 1.1
- Outline of Indonesia: Natural Earth, public domain

## Films and photos

Each region keeps its media in `public/projects/assets/<slug>/`. A film has a wide cut (`name.mp4`), a tall cut for phones (`name-tall.mp4`) and a still picture of each (`.webp`). A photo on the wall also needs a small copy (`name-small.webp`, 760 px wide). 
A film that also exists as `name-av1.mp4` is offered in that finer and smaller kind wherever the device plays it easily; the
plain `name.mp4` (H.264) must always be there for all others. A first picture may exist as `.avif` too.

The four facts and the glass over the pictures are painted by `public/projects/assets/js/paint.js` (WebGL 2): the dry land,
the green coming back, the evening with its lamps, and the bending of light in the glass. Where a browser cannot do that,
the same words stand on the plain film and on frosted glass. `flight.homes` and `flight.village` in the region file say where
the houses stand in the last picture of the film (0 to 1 from the left and from the top), and `flight.tells` at which second
of the film each fact begins. `js/lens.js` bends the picture behind the menu and the switch, in Chrome and Edge only.

Save web sizes only, without sound, location or other hidden data, and without recognisable faces. Photos by others keep their credit in `credits` of the region file.
