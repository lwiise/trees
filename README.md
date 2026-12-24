# Fasila: pitch preview

A draft site for a tree-planting sadaqah jariyah brand. "Fasila" is a placeholder name.
Built to be shown on a laptop or projector.

## Run it

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

Then open http://localhost:3000. If that port is busy, `npm start` picks another one and prints its address.
For live editing use `npm run dev` instead of the last two.

The build writes the finished site to `out/` as plain static files, and `npm start` serves that folder.

## Only the project pages are open

For now the finished site has two pages: `/projects/` and `/projects/indonesia/jambi/`. After every build
`src/projects/close.mjs` takes all other pages out of `out/`, and the home page and every other address show "Coming soon".
Nothing is lost: the pages are still in `src/app`, and `npm run dev` shows them. To open the whole site again, delete the
`postbuild` line in `package.json`.

## On Netlify

The site is a static export, so Netlify only has to run the build and publish `out/`.

- Connect the repository in Netlify and leave the build settings alone: `netlify.toml` sets the build command,
  the publish folder and the Node version, and it overrides whatever the Netlify screens show.
- Every push to `main` is built and published by Netlify.
- Without a connected repository: build with the site's address set, then drag the `out` folder onto the site's
  Deploys page. On macOS or Linux: `URL=https://your-site.netlify.app npm run build`. On Windows, put the line
  `URL=https://your-site.netlify.app` in a file named `.env.local` next to `package.json`, then run `npm run build`.
- `public/og.jpg` is the picture chat apps show when the link is shared. Its address has to be absolute and is taken
  from `URL` at build time (see `src/app/layout.tsx`). Netlify sets `URL` by itself when it runs the build. A build
  on your own machine without it points the picture at localhost, and chat apps then show no picture.
- After renaming the Netlify site or adding a domain, use "Trigger deploy" on the Deploys page once, so the
  picture's address follows the new name.
- The pages ask search engines not to list them, because this is a concept preview with sample content.

## The project pages

`/projects/` (all regions) and `/projects/indonesia/jambi/` (one region, and the template for the others) are plain
HTML pages without React. `npm run dev` and `npm run build` first write them into `public/projects` from
`src/projects/content.mjs`, which holds every word, number and photo. How to change them: `src/projects/README.md`.

## Presenting

- The opening (hadith and sapling) plays once on load and takes about ten seconds. Press `R` to replay it.
- The sapling is real-time 3D. If the machine cannot keep up, or has no WebGL, it switches by itself to a
  pre-rendered sequence of the same scene. To force one or the other, add `?plant=video` or `?plant=live` to the address.
- The map needs a connection for its detail tiles. Without one it still shows the continents, pins, stories and photos.
  On the map: click a pin for its story, use the arrows in the panel (or the left and right keys) to move between
  plantings, hold Ctrl or Cmd while scrolling to zoom.
- Open the page once before the meeting so every image and texture is already cached.

## Where things live

- `src/lib/site.ts`: all copy, the hadith and the only references the site may cite. The Arabic must not be edited.
- `src/components/story/HeroStory.tsx`: the opening and the pinned scroll story.
- `src/components/plant/sapling.ts`: the procedural sapling (three.js). `PlantCanvas.tsx` wraps it and handles the fallback.
- `src/components/map/`: the case-study map. `src/data/caseStudies.ts` holds its sample data.
  It runs on MapLibre GL with free OpenFreeMap tiles, so no account or key is needed. Moving to Mapbox later
  is a small change, described at `createMap` in `MapSection.tsx`.
- `src/data/image-credits.json`: source and licence of the placeholder photographs. For those on the project pages see
  `src/projects/README.md`.
- `src/projects/`: the project pages (see above). Their stylesheet, script, fonts and photos are in `public/projects/assets`.
- `/lab`: a bare stage for tuning the sapling and re-rendering the fallback frames (`public/plant/frames`).
- `scripts/`: the two commands that re-render those frames. Run them again whenever the sapling or its
  camera changes, otherwise the fallback no longer matches the live plant. Usage is at the top of
  `scripts/capture-frames.cjs`.

## Placeholders to replace before launch

Brand name, all photography, the case studies (people, numbers, stories), and the contact address.
On the project pages: everything with a dotted line under it or a small label such as "Stand-in".
Also remove the `robots` line in `src/app/layout.tsx` so search engines can list the real site.
