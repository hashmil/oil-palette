# Oil palette web app: brief
Created: 2026-12-12

## What this is

A personal web app for planning an oil painting palette. Hash paints oils as a beginner and follows step-by-step guides on pages.hashir.dev (tube-train, galle-lighthouse). This app is where he lays out his tubes, mixes colours and saves the palette. Personal tool, not a product.

## What it must do

- Fit the viewport. No page scroll at any size. Phone, iPad and desktop all matter; he often has it on a phone or iPad at the easel.
- The palette is the hero: big, centred, looks like a real palette with real paint on it.
- A panel slides in with his tubes. Adding a tube puts a blob in its proper place on the palette (see layout below), not wherever.
- A way to mix: pick two or more blobs (or drag one into another) and get a mixed pile in the mixing area, with rough ratios (for example 3 parts white to 1 part ochre). Mixed colour must behave like paint, not like RGB averaging: blue plus yellow gives green, white tints cool slightly, and so on.
- Save the palette as JSON (download and copy).
- Import JSON (file or paste).
- A "Paste this to your AI" button that copies a prompt to the clipboard. The prompt explains the JSON shape, lists his tubes, and asks the AI to return a palette in that shape. Then he pastes the AI's answer back in through the import box.

## His tubes (the source of truth)

Winsor & Newton Winton Oil Colour Basic Set, 10 x 21 ml:

- Titanium White
- Cadmium Yellow Pale Hue
- Yellow Ochre
- Cadmium Red Deep Hue
- Burnt Sienna
- Burnt Umber
- French Ultramarine
- Phthalo Blue
- Viridian Hue
- Ivory Black

Store them as data so more tubes can be added later. Include the pigment codes if you look them up from Winsor & Newton's own pages, and say where each came from.

The guides also use a Zorn palette (Titanium White, Yellow Ochre, Cadmium Red Deep Hue, Ivory Black). A preset for that is a good idea.

## Palette layout he already uses

His palette is a clear rectangular acrylic palette. The tube-train guide has a "palette set-up" drawing at the top of its Colours section (sideways palette, weekend layout): tubes in a row along the far edge, white set apart with the most space, warm to cool order, open mixing space in the middle. Read the live page before designing the layout: https://pages.hashir.dev/tube-train (open, no password). Source is in `~/Dev/personal/oil-painting-first-study/tube-train/build.py`; read it, do not edit it.

Vault context (read only): `~/Obsidian/HM/01_Areas/Personal/Oil Painting - Kit, Guides and Progress.md`. Palette photos from real sessions are in `~/Dev/personal/oil-painting-first-study/tube-train/progress/` (look for the palette shots). Use these as the visual reference for what his palette really looks like.

## The open question: how to render it

Work out the best way to make paint look somewhat real, and show it rather than describe it. Two separate problems:

1. Colour mixing. Plain RGB mixing is wrong for paint. Look at Kubelka-Munk pigment mixing: Mixbox (Secret Weapons) and spectral.js are the two known options. Check each one's current licence and size from their own repos before choosing. This is personal and non-commercial, but say what the licence allows.
2. Paint look. Thick blobs with ridges, gloss and soft edges. Options: Canvas 2D with layered gradients, SVG filters (feTurbulence plus lighting), or a WebGL fragment shader using a height map with normal-based lighting. Mixing piles could be a height field you add paint into.

Recommend one, with the reasons, after building the mockups below.

## Research first (Hash asked for this)

Before the mockups, do a short research pass on colour mixing in code and real paint, and write it up as `RESEARCH.md` in this folder:

- how real oil pigments mix (subtractive, Kubelka-Munk absorption and scattering, tinting strength: why Phthalo Blue swamps a mix and why white cools and dulls)
- what code libraries and papers exist for it (Mixbox paper and library, spectral.js, any newer work), with licence, size and accuracy for each, checked against their own repos or papers
- how digital paint apps (Rebelle, Procreate, Fresco live oils and others) render wet, thick paint, where they say so publicly
- what that means for this app: which mixing model, which rendering route, and how to get tinting strength right for his 10 tubes

Mark each claim [VERIFIED] with its source or [INFERENCE]. Keep it to what affects the build. Use web search; no paid tools.

## First task: mockups only

1. Build 2 or 3 static or lightly interactive HTML mockups in this folder, each a different rendering route for the same palette (for example: Canvas 2D, SVG filters, WebGL shader). Same layout, same 10 tubes, one mixed pile, so they compare fairly.
2. Show the whole app layout in at least one of them: palette centre, tube panel sliding in, mix controls, save, import and the AI prompt button. Placeholder behaviour is fine.
3. Look at each render yourself, full size, in ego-browser at phone width (390 px) and desktop, before showing it. Check there is no scroll.
4. Show Hash the renders side by side and give a recommendation. Then stop. Do not build the full app until he picks a direction.

## Rules

- Keep it small. Plain HTML, CSS and JS, or Vite if a build step clearly helps. No backend.
- British English. No em dashes in any copy or comments.
- No paid image generation. Paint should be drawn in code.
- Local git only: commit is fine, no remote, no deploy, no publish to pages.hashir.dev without Hash's yes.
- Python through `uv`. Node CLIs through mise, never `npm i -g`.
