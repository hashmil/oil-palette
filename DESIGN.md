# Overview

A personal tool for planning an oil palette at the easel. Reader: Hash, on a phone or iPad propped near the easel, sometimes on the desktop.

Artefact: a clear acrylic palette lying on a mid-grey work surface. The palette is the page. Everything else is a tool lying next to it: a slim tray along the top for file actions, a tube box that slides in from the side, a mixing slip along the bottom.

Idiom: workbench. One object in the middle, tools at the edges, no page furniture around it.

# Colors

- `--surface` #8d8a84: the mid-grey paper taped under the palette. Source: vault note and tube-train guide, which tell him to put mid-grey or kraft paper under the clear palette so values read true. Mid-grey chosen over kraft because it does not push mixes warm.
- `--surface-deep` #7d7a74: shadow under the palette and the thumb hole.
- `--acrylic` rgba(255,255,255,0.07) with edge highlight rgba(255,255,255,0.55): clear acrylic. Stated choice: clear plastic over grey reads as a slightly lighter grey with a bright rim.
- `--ink` #1d1d1f, `--ink-2` #5f5b53, `--line` #8a8780: from the tube-train guide's palette drawing (stroke #8a8780, note text #5f5b53).
- `--paper` #f5f3ef: tool panels. Source: the guide's palette box background.
- Paper steps for borders, hover and stepper buttons: #eceae4, #ebe8e1, #e2dfd8, #dcd8cf, #cfcac0. Stated choice: `--paper` darkened in small steps so lines stay in the same warm grey family.
- `--focus` #233978: selection ring. Source: the guide's French Ultramarine swatch, the one blue already in his visual vocabulary.
- Tube colours: per tube in `mockups/shared/tubes.js`, from the guide's tube dots. Phthalo Blue and Viridian Hue are not on the guide and are my own picks, marked as such in the data.

# Typography

One face: the system UI stack (-apple-system, Helvetica, Arial). Source: every guide page on pages.hashir.dev uses it, so the tool reads as part of the same kit.

Steps (px): 11, 13, 15, 18, 22. Ratio roughly 1.2. Labels 13, controls 15, panel headings 18, the mix result 22.

# Layout

Full viewport, no scroll: `100dvh` grid with three rows (tray 48 px, palette 1fr, mixing slip auto). The palette scales to fit the middle row with `contain` logic in JS, keeping the 620 x 415 drawing ratio of the guide's palette.

Spacing rhythm 4, 8, 12, 20. Side gutter 12 on phone, 20 on desktop.

The tube box slides over the right side on desktop (320 px) and up from the bottom on phone (60% height).

# Elevation

Depth exists only where it is physical: the palette casts a soft shadow on the paper, paint casts tiny shadows on the palette. Tool panels sit flat on the surface with a 1 px line, no shadow, except the sliding tube box which has one shadow because it really is on top.

# Shapes

Radius 10 on panels and buttons, from the guide's card radius family (12 there, 10 here because controls are smaller). Swatches are circles because paint dabs are round.

# Components

- Tool tray: preset menu, Tubes, Save, Import, Paste to AI.
- Tube box: ten rows, swatch, name, pigment code, on/off.
- Mixing slip: chosen blobs with a parts stepper each, the mixed swatch, a smaller "plain RGB would give" swatch, and a Mix button.
- Import sheet: paste box and file picker.

# Update, 12 December 2026: app chrome follows Apple's system look

Hash asked for a modern Apple-like UI. The palette and its mid-grey paper are unchanged; the controls around it now use iOS system values:

- Colours: iOS label #000, secondaryLabel rgba(60,60,67,.6), tertiaryLabel rgba(60,60,67,.3), tertiarySystemFill rgba(118,118,128,.12), separator rgba(60,60,67,.29), systemGroupedBackground #f2f2f7, cells #fff, systemBlue #007aff for actions, systemRed #ff3b30 for removing. Source: Apple's published system colours.
- Material: rgba(246,246,248,.82) with saturate(180%) blur(24px) on the toolbar, recipe card, menu and sheets. This is solving a depth problem: those surfaces float over the palette.
- Type: system font (SF on Apple devices) at 13, 15, 17 px; titles 17 semibold.
- Shapes: toolbar capsule radius 16, cards and sheets 20 (phone sheet 14 at the top corners), menu 14, pills fully round. Segmented control and menu follow the iOS controls.
- Icon: flat cream palette with four paint dots on French Ultramarine (#233978), the guide's own blue.
The sections above describe the first mockups and are kept for history.
