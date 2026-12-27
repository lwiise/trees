# The project pages

- `/projects/`: all projects, Morocco with six regions and Indonesia with three
- `/projects/indonesia/jambi/`: one region in Indonesia, and the template for all the others

They are plain HTML pages, without React. The only library is Lenis (MIT), which makes the page glide with a mouse wheel; phones and tablets scroll by themselves. The styles stand in the page itself (`build.mjs` puts them there from
`public/projects/assets/css`), so nothing has to be waited for before the first picture. `build.mjs` writes them into `public/projects`. The finished HTML is not kept in git: `npm run dev` and
`npm run build` write it first, so a changed text is online after the next push.

How the pages are put together:

| Page | Order | Styles and script |
|---|---|---|
| Both | header, footer, colours, glass, frames, words that light up | `assets/css/site.css`, `assets/js/site.js` |
| Projects | opening with the two countries, Morocco, Indonesia, the founding hadith, the goal | `assets/css/projects.css`, `src/projects/projects.js` |
| Region | opening, snapshot, map, story, film of the people, how we work, partner, numbers, hadith, gallery, choosing a tree, other projects | `region.mjs`, `regions/<slug>.mjs`, `assets/css/region.css`, `assets/js/region.js` |

The look, in short:

- **One family of colours**, at the top of `site.css`: white, one pale stone, one dark green for words, buttons and the footer, and the green of the logo for the region on the map.
  Every ground is one flat colour. All other colour comes from the photos and films.
- **The menu** hovers over the page as a bar of glass. Its words are white over a part that is, or holds, `data-dark`, and green over all others. `site.js` finds out which part lies under it.
- **Openings fill the window.**
- **Veil** (`.veil`): white words on a photo or film stand on one even veil. `--v` says how strong it is. Measure the contrast after changing a photo.
- **Glass** is one material in two tones: `.clear` with white words on photos and films, `.glass` with green words on white and stone, and for the purchase. The filter first draws the tones behind it together, so the words stay readable.
  Write its numbers out in full: some versions of Safari show no glass when they are variables. `.notch` cuts the corner for a round button (`.go`).
- **From one part to the next** there are only two ways. A part with `data-stay` stands still and darkens a little, and the next one, a `.sheet` with round corners, comes over it. Or the next picture (`data-frame`) opens from a frame to the edges of the window.
- **Cards** (`.pop`) come up over a photo that stands still, and grow into their place once.
- **One film at a time** runs while the page moves. Two at once make it jerky.
- **The gallery** of a region: one film fills the window, two sentences come and go on it (`letters`), and the camera goes back to show two more films and four photos.
- **The record of a tree** (`record` in `content.mjs`) is an example with made-up values, and carries the tag that says so.
- **Motion is quiet:** things fade in once, words of a hadith or a quote light up while they are read (`data-read`), figures light up one after the other (`.digits`).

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
| Change a region card on the projects page | its line under `countries` |
| Change the goal and the cards beside it | `projects.million` |
| Hide all labels and dotted lines for a presentation | `showMarks = false` |
| Add a region page | Copy `regions/jambi.mjs`, change the words, put its films and photos into `public/projects/assets/<slug>/` under the same names, then add it to `pages`. Its card becomes a link by itself. |
| Put in prices | Set `currency`, for example `'USD'`, then a `price` for each species |
| Use the real place on the map | Set `province` and `areas`; `also` holds other regions of the country, in a lighter green |

A photo needs a `.webp` and an `.avif` of the same name; cards need a `-small` copy of both. Afterwards run `soft.py` (see below).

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
- **Films wait their turn:** a film further down is fetched only when the photos around the reader are there, one film at a time.

## What is not real yet

- **Photos on the projects page.** All six of Morocco are placeholders. Those of Indonesia were supplied for this website.
- **Texts.** The words about Jambi were supplied (December 2026), some of them shortened to whole sentences that fit. The words on the
  projects page, the first step of the map and most headings were written for this sample.
- **Prices and planting times** on the region page are examples.
- **Photos on the region page.** The films and most photos were supplied for this website. The bird behind the hadith, and the barbet,
  the simpai and the butterfly in the gallery are by others: see `credits` in the region file.
- **Names of the regions.** Only Jambi and Bengkulu have one, and both still have to be confirmed.
- **The goal.** One goal for both countries, or one for each: still open.
- **The record of a tree.** Number, date and status are examples.
- **Text marked “to come”.** It says what belongs there.
- **The place on the map.** Province and village are real. The exact planting areas inside the village are not marked yet.
- **The cart.** It only counts, in the open browser tab. Nothing is sent and nothing is charged.

The two hadith are exactly as supplied. The home page shows another translation of the first one: settle on one wording
before launch.

## Good to know

- The texts of the menu are `menu` in `content.mjs`.
- The script looks for the same class names as the stylesheet. Rename a class in both files, or in neither.
- With reduced motion switched on, or without JavaScript, everything is shown in a plain, readable order.
- Remove the `robots` line in `build.mjs` when search engines may list the pages.

## Where the parts come from

- Logo, icons, colours and pattern: the Then Plant It brand files
- Projects page: the photos of Indonesia were supplied for this website. The placeholders of Morocco are under the Unsplash, Pexels or Creative Commons
  licence; those that need a name are listed in the footer of the page
- Films and photos of the region page: supplied for this website, except those listed under `credits` in the region file, with
  their authors and licences
- Manrope, and Noto Naskh Arabic for the sign ﷺ: SIL Open Font License 1.1
- Outline of Indonesia: Natural Earth, public domain
- Lenis 1.3, soft scrolling: MIT License, (c) darkroom.engineering

## Films and photos

Each region keeps its media in `public/projects/assets/<slug>/`. A film has a wide cut (`name.mp4`), a tall cut for phones (`name-tall.mp4`) and a still picture of each (`.webp`). A photo in the gallery also needs a small copy (`name-small.webp`, 760 px wide). 
A film that also exists as `name-av1.mp4` is offered in that finer and smaller kind wherever the device plays it easily; the
plain `name.mp4` (H.264) must always be there for all others. A first picture may exist as `.avif` too.

Save web sizes only, without sound, location or other hidden data, and without recognisable faces. Photos by others keep their credit in `credits` of the region file.
