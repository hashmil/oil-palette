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

# Update, 12 December 2026: app chrome follows Liquid Glass

Hash said the first Apple-style pass felt like old iOS and the bottom panel wasted space. The chrome now follows Apple's current language, Liquid Glass (iOS 26, refined in iOS 27). The palette, its mid-grey paper and the paint are unchanged, and nothing tinted ever sits over paint or a swatch.

Sources, strongest first:
- Apple, "Adopting Liquid Glass" and the HIG Color page (primary, read 12 December 2026): controls float in their own layer above the content, toolbar items are grouped into separate glass shapes, controls are rounder and concentric with the screen corners, inset sheets have larger corners and grow more opaque as they get bigger, colour goes on the background of one prominent button, and custom glass should be used sparingly.
- MacRumors, 10 June 2026 (secondary): iOS 27 adds a darker edge around glass, brighter highlights, better diffusion and a transparency slider. Used for the darker outer edge only.

No library. Checked GlassKit (MIT, 115 KB minified CSS, a general component kit), liquidGL (no SPDX licence, WebGL with its own page rasteriser, warns Safari is unstable with large elements), ybouane/liquidglass (no licence) and liquid-glass-js (MIT, not updated since June 2025). Real refraction on the web needs WebGL or SVG filters in `backdrop-filter`. WebKit bugs 245510 and 313914 (the latter filed June 2026) report that Safari drops `url()` filters in `backdrop-filter`; I found no shipped fix, so treat that as likely rather than proven. Either way hand-written CSS with `backdrop-filter: blur() saturate()` is the honest fit for a small offline app.

Layout:
- Toolbar: no bar. Three floating glass groups: painting picker, palette picker, and a round More button. All 44 px tall. The palette picker lists the guide's palettes in data order with each one's `short` label (on phones without the tube count in brackets). The closed slip shows the palette's `about` sentence where it has one.
- Palettes the app worked out (`worked: true`): the recipe head shows a small "aim" swatch, the full-palette colour it tries to match, overlapping the result swatch so the gap is visible.
- More menu: a glass popover that grows from its button, with a Numbered / Grouped layout switch at the top and icon-led items below.
- Slip on phones and iPad portrait: a small glass capsule with the colour count when nothing is chosen; an inset sheet of fixed height (`--slip-h`: on phones 26% of the screen height, 184 to 250 px; on iPad portrait 18%, 184 to 216 px) once a pile or tube is tapped. The fixed height means moving between colours never moves the paint. With the sheet closed the palette gets the whole stage; where it is limited by width (a tall phone) it already sits where it will be with the sheet open, so the first tap does not move it either. On a short screen, where the palette is limited by height, opening the sheet shrinks it once.
- Slip on wide landscape screens (900 px and wider, 5:4 or wider): a 360 px inspector column on the right. It never changes the palette's size, and the recipe fits without scrolling.
- Tubes: an inset sheet, from the bottom on phones and from the right on wider screens, with a blue checkmark to close it, as iOS sheets do.
- Import and text fallback: a modal glass card with an X to cancel.

Values:
- Glass: white at 62% with a soft top sheen, `blur(14px) saturate(170%)`, a bright inner rim and a darker 0.5 px outer edge (iOS 27). Big surfaces (open slip, menu, sheets, toast) use 86% white, as iOS sheets get more opaque.
- Text: label #000; secondary rgba(40,40,46,.74), darker than iOS secondaryLabel so it passes on glass over the grey (measured 5.1:1 on the capsule, 5.7:1 on the open sheet).
- Blue #0062dc for links, chips that jump to another colour, and the one prominent button. Apple's systemBlue (0,136,255) and its increased-contrast value (30,110,244) both fall below 4.5:1 on this glass; #0062dc measures 4.7:1 on the sheet and white on it passes. Red #b40019 for Scrape off and Remove, for the same reason (Apple's #e9152d measured 3.3:1 on the pale red pill).
- Shapes: capsules fully round; open slip and sheets 32 px on phones, 28 px wider; menu 26 px; list sections 22 px.
- Motion: sheet curve cubic-bezier(.32,.72,0,1); a small overshoot spring for the menu and segmented thumb. None of it changes layout, so the WebGL palette is never redrawn during an animation.
- Group captions in the grouped layout: 11 palette units, semibold, black with a faint light halo (black measured about 4.9:1 on the acrylic).
- Accessibility: every control has at least a 44 px hit area (some through an invisible extension), visible focus ring in the blue, Escape closes the top layer. Reduce Transparency swaps glass for solid #eeedea; Increase Contrast adds solid fills and a 1 px dark border; Reduce Motion turns off every animation and transition.

The sections above describe the first mockups and the first Apple-style pass and are kept for history.
