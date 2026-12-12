# To do

Everything Hash has asked for on this project, in order, and where it stands.
`[x]` done and live · `[~]` in progress · `[ ]` not started · `[?]` waiting on Hash

## Done

- [x] Research pass on paint mixing and rendering (`RESEARCH.md`)
- [x] Three rendering mockups compared (Canvas 2D, SVG filters, WebGL); WebGL chosen
- [x] App live at https://colours.hashir.dev (static Worker `paint-colours`)
- [x] Paintings: Wimbledon Park Tube and Galle Lighthouse, Full and Zorn palettes
- [x] Every guide colour mixed onto the palette, including colours made from other mixes, plus the Zorn Burnt Sienna stand-in
- [x] Installable app (PWA) with a flat icon, works offline
- [x] Menu cleaned up: actions folded into one menu
- [x] Tubes list explained: "For this painting" and "Other tubes" instead of "Needed"
- [x] Recipes show each ingredient's share and a colour split bar
- [x] Apple-style chrome, then Liquid Glass style (floating glass controls, compact empty state, recipe sheet)
- [x] Public repo: https://github.com/hashmil/oil-palette
- [x] Numbered or Grouped layout (grouped by the guide's steps, with captions)
- [x] Palette picker is a dropdown, built from data
- [x] Three more palettes worked out by the app: Apelles, Earth, Primary triad (with an aim swatch and how close each gets)
- [x] Tube strengths refitted to all 53 guide recipes (error 6.3 to 3.2)

## Done on 12 December (port)

- [x] Port to Aborady's scaffold (TanStack Start, Tailwind, shadcn), static build, on branch `tanstack` (pushed). Preview: https://paint-colours-preview.hashirm.workers.dev
- [x] Smooth animation throughout (on `tanstack`): palette shrinks smoothly as the recipe sheet opens, sheets, menus, layout cross-fade, split bar
- [x] "Scrape all off" with Undo, and "Reset everything" (on `tanstack`)
- [x] Hash approved: TanStack version merged to `main` and live at https://colours.hashir.dev (12 Dec 2026)

## Next

- [x] 21st.dev look on branch `ui-21st-react` (pushed), preview: https://paint-colours-21st.hashirm.workers.dev. Motion Primitives by ibelick (MIT): sliding highlights, rolling numbers, morphing recipe title. 21st.dev now needs a signed-in account for component code, so only this author was used
- [?] Hash to compare https://paint-colours-21st.hashirm.workers.dev with https://colours.hashir.dev and decide
- [ ] Delete the `paint-colours-preview` Worker once no longer needed (ask first)
- [ ] React hydration warning (#418) logged once per load; comes from the scaffold's SPA mode, page works

## Open

- [ ] Bug on live: Reset everything does nothing when started from `/free` (the app remounts on the way to a painting and the reset is lost)

- [ ] Try it on a real iPhone and iPad: glass, safe areas above Safari's bottom bar, home-screen app, smoothness
- [ ] Import: "Choose file" cannot be reached with the keyboard
- [ ] Strength card from real tubes (each tube with white at 1:1, 1:4, 1:10, photographed in daylight) to replace estimated strengths and tube colours
- [?] Add the link to the vault note "Oil Painting - Kit, Guides and Progress"
- [?] Public repo: BRIEF.md shows the vault path; an old commit names the employer in RESEARCH.md. Clean up or leave
