# Paint colours

A small web app for planning an oil painting palette, live at **https://colours.hashir.dev**.

Pick a painting guide (Wimbledon Park Tube or Galle Lighthouse, from pages.hashir.dev) and a palette: full, Zorn, or one of the limited palettes the app worked out. Every colour in the guide is shown mixed onto a clear palette, numbered, including colours made from other mixed colours. Tap a pile for its recipe, with each ingredient's share. Tap tubes to mix your own. It installs as an app on iPhone and iPad (Add to Home Screen) and works offline after the first visit.

- Paint is drawn with a WebGL shader over a height map: gloss, ridges, shadows.
- Your own mixes use [spectral.js](https://github.com/rvanwijnen/spectral.js) 3.0.0 (MIT, Kubelka-Munk mixing; licence in `web/src/lib/paint/spectral-LICENSE.txt`) with a tinting strength per tube. Guide colours show the guide's own colour.
- Tubes are Winsor & Newton Winton oils; pigment codes are from Winsor & Newton's Winton composition table.

## Files

- `web/` the site: a TanStack Start app on Bun (scaffolded with create-at3ch-app 0.4.0), built as static files in SPA mode. Read `web/AGENTS.md` first.
  - `web/src/lib/paint/` the palette itself: tube data and slots (`tubes.ts`), the guides' colours (`paintings.json`, generated), geometry and mixing (`scene.ts`), the WebGL renderer (`renderer.ts`) and what the app shows (`model.ts`).
  - `web/src/components/paint/` the React chrome: toolbar, recipe slip, Tubes sheet, Import dialog.
  - `web/src/routes/` one route per palette: `/tube-train/full`, `/galle-lighthouse/zorn`, `/free`. `/` opens the last palette, and old links like `/#tube-train/zorn` still work.
  - `web/scripts/build-sw.ts` writes the offline service worker after each build.
- `tools/extract-paintings.cjs` reads the recipes from the live guides and writes `web/src/lib/paint/paintings.json`. Run it when a guide's colours change. `fit-palettes.cjs` and `fit-strengths.cjs` use the app's own tube data and spectral.js (Node 23 or later, after `bun install` in `web/`).
- `RESEARCH.md` how paint mixes, which libraries exist, and why this route.
- `mockups/` the three rendering routes compared before building (Canvas 2D, SVG filters, WebGL).

## Run and deploy

```sh
cd web
bun install
just dev     # http://localhost:3000
just check   # format, lint, typecheck
just test    # unit tests, then builds and tests the static output
just build   # static site into web/dist/client
```

Deploy from the repo root with `wrangler deploy` after `just build`: a static assets Worker serving `web/dist/client`, with `index.html` for every path that has no file (see `wrangler.toml`).
