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

- [x] 21st.dev variant tried and rejected by Hash (12 Dec). Lessons saved in the vault note "21st.dev and Web UI Libraries - Trial and Lessons - 2026-12-12". Branches `ui-21st` and `ui-21st-react` and both preview Workers deleted
- [x] Bug fixed: Reset everything from `/free` now clears everything (tested on live; the old build failed the same test)
- [x] Import: "Choose file" reachable by keyboard
- [x] Vault: link added to "Oil Painting - Kit, Guides and Progress"; the at3ch-app note now records that static builds work
- [x] BRIEF.md: private paths removed

## Open

- [?] Try it on a real iPhone and iPad: glass, safe areas above Safari's bottom bar, home-screen app, smoothness. Needs Hash: this Mac has no iOS Simulator and agent device access is off
- [?] Strength card from real tubes (each tube with white at 1:1, 1:4 and 1:10, photographed in daylight) to replace estimated strengths and tube colours. Needs Hash to paint it
- [?] Public repo history: old commits still contain the vault path and the employer name. Removing them means rewriting history and force-pushing `main`. Hash to decide
- [ ] React hydration warning (#418) logged once per load. Harmless. Ruled out: the TanStack devtools (warning stays without them, now dev-only anyway). A development build did not run as served, so the exact mismatch is still unknown
