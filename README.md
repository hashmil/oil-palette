# Paint colours

A small web app for planning an oil painting palette, live at **https://colours.hashir.dev**.

Pick a painting guide (Wimbledon Park Tube or Galle Lighthouse, from pages.hashir.dev) and a full or 4-tube Zorn palette. Every colour in the guide is shown mixed onto a clear palette, numbered, including colours made from other mixed colours. Tap a pile for its recipe, with each ingredient's share. Tap tubes to mix your own. It installs as an app on iPhone and iPad (Add to Home Screen) and works offline after the first visit.

- Paint is drawn with a WebGL shader over a height map: gloss, ridges, shadows.
- Your own mixes use [spectral.js](https://github.com/rvanwijnen/spectral.js) (MIT, Kubelka-Munk mixing) with a tinting strength per tube. Guide colours show the guide's own colour.
- Tubes are Winsor & Newton Winton oils; pigment codes are from Winsor & Newton's Winton composition table.

## Files

- `app/` the site. Plain HTML, CSS and JS, no build step.
- `tools/extract-paintings.cjs` reads the recipes from the live guides and writes `app/js/paintings.js`. Run it when a guide's colours change.
- `RESEARCH.md` how paint mixes, which libraries exist, and why this route.
- `mockups/` the three rendering routes compared before building (Canvas 2D, SVG filters, WebGL).

## Run and deploy

Open `app/index.html` in a browser, or serve the folder. Deploy with `wrangler deploy` (static assets Worker, see `wrangler.toml`).
