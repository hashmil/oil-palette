# Research: mixing and drawing oil paint in a web app
12 December 2026

Short, and only what changes the build. Each claim is marked:

- **[VERIFIED]**: I read it at the source named.
- **[SEARCH]**: from a web search summary. I did not read the page myself.
- **[INFERENCE]**: my own reasoning or a measurement I made here.

## 1. How real oil pigments mix

**Paint mixes by taking light away.** Each pigment absorbs some wavelengths and scatters the rest back. Mix two and the absorptions add up, so blue and yellow leave mostly green light. Screens add light instead, which is why averaging RGB values turns blue and yellow into grey-khaki. [VERIFIED: the Mixbox paper's opening, Sochorová and Jamriška 2021, makes this point with exactly this example.]

**Kubelka-Munk (KM) is the standard model.** Each pigment gets two curves across the spectrum: absorption (K) and scattering (S). For a thick, opaque layer the colour depends on the ratio K/S at each wavelength. A mix's K and S are the concentration-weighted sums of its pigments' K and S. [VERIFIED for the K/S relation and single-constant form: spectral.js README. The two-constant weighted-sum form is standard KM; I did not read a primary text for it, so treat that detail as INFERENCE.]

**Tinting strength is why Phthalo Blue swamps a mix.** Strength is how far a small amount of a pigment moves a mix. Phthalocyanine pigments absorb very strongly per gram, so a rice grain of Phthalo Blue turns a whole pile of white sky-blue, while the same grain of Yellow Ochre barely shows. [INFERENCE, consistent with painters' advice and with the measurement in section 4. I did not find a primary source giving numbers for these Winton tubes.]

**Viridian Hue in this set is really phthalo green.** Winsor & Newton list Winton Viridian Hue as PG7 [VERIFIED: W&N Winton composition table]. PG7 is phthalocyanine green, a strong stainer, unlike true viridian (PG18), which is weak. So treat Viridian Hue like Phthalo Blue: tiny amounts. [INFERENCE from the pigment code.]

**White cools and dulls.** Titanium white scatters very strongly and absorbs almost nothing, so adding it lightens a colour and pulls its chroma down. Warm earths (Ochre, Sienna) lose their glow fastest and can read slightly cool or chalky. Winton Titanium White is PW4 and PW6 (zinc white plus titanium white) in safflower oil. [VERIFIED for the pigment and oil: W&N table. The cooling explanation is INFERENCE; my search found no primary source that states it, and a search summary that tried was itself reasoning, not quoting.]

## 2. His 10 tubes: pigment codes

Source for every row: Winsor & Newton, Winton Oil Colour composition table, uk.winsornewton.com/pages/winton-oil-colour, read 12 December 2026. [VERIFIED]

| Tube | Pigments | Opacity | Oil |
|---|---|---|---|
| Titanium White | PW4, PW6 | Opaque | Safflower |
| Cadmium Yellow Pale Hue | PY74 | Opaque | Linseed |
| Yellow Ochre | PY42 | Opaque | Linseed |
| Cadmium Red Deep Hue | PO36, PR170 | Opaque | Linseed |
| Burnt Sienna | PR101 | Transparent | Linseed |
| Burnt Umber | PBr7 | Opaque | Linseed |
| French Ultramarine | PB29 | Transparent | Linseed |
| Phthalo Blue | PB15 | Transparent | Linseed |
| Viridian Hue | PG7 | Transparent | Linseed |
| Ivory Black | PBk9 | Opaque | Linseed |

All ten are Series 1, lightfastness I except Cadmium Red Deep Hue (II). [VERIFIED, same table.] The table gives PB15 with no suffix, so I cannot say which phthalo blue form it is.

## 3. Libraries and papers

| | Mixbox | spectral.js |
|---|---|---|
| What it is | KM pigment mixing behind an RGB-in, RGB-out API. Colours become a "latent" made of 4 primary pigments plus a leftover RGB term; you mix latents linearly | Single-constant KM. Builds a 38-point reflectance curve from RGB by blending 7 stock curves, mixes in K/S, converts back via CIE 1931 and D65 |
| Licence | CC BY-NC 4.0. Commercial use needs a paid licence from Secret Weapons | MIT |
| Size (npm) | mixbox 2.0.0: 176,527 bytes (UMD build) or 174,359 bytes (ES module), about 124 KB gzipped (ES module). It carries a lookup table | spectral.js 3.0.0: 11,798 bytes minified, 5,863 bytes gzipped |
| Last code push | 30 January 2024 | 1 January 2026 |
| Tinting strength | Not exposed. Strength is whatever the 4-pigment fit implies from the RGB | Per-colour `tintingStrength`, set by hand. The README says strength cannot be worked out automatically |
| Shader version | Yes, GLSL plus a lookup texture | Yes, a `shader` folder in the repo |

Sources: Mixbox LICENSE file and README in the npm package; spectral.js README, LICENSE and source in the npm package; GitHub API for push dates and licences. [VERIFIED for every cell.]

**What the Mixbox licence means here.** Personal, non-commercial use is allowed if you credit Secret Weapons. Anything for Publicis or a client would need their commercial licence. [VERIFIED: LICENSE text.]

**Mixbox paper.** Sochorová and Jamriška, "Practical Pigment Mixing for Digital Painting", ACM Transactions on Graphics 40(6), article 234, 2021 (SIGGRAPH Asia), doi 10.1145/3478513.3480549. The method rests on four primary pigments; the authors name more than four as a limitation and future work. [VERIFIED: paper PDF from CTU Prague.] Mixbox is reported to ship inside Rebelle and a Blender fluids add-on. [SEARCH]

**A quirk in spectral.js that matters for ratios.** Its mix weight is factor² × tintingStrength² × luminance (source line 381). So passing "3 parts" as 3 weights it as 9, and dark pigments get less weight by luminance. The mockups pass the square root of the parts so that 3 parts means 3 parts. [VERIFIED: read the source. The fix is mine.]

**Older and newer work.** RealPigment (Lu and others, 2014) learns KM-like mixing from photos of real mixing charts; Pigmento (Tan and others, 2019) splits images into pigment layers; IMPaSTo (Baxter and others, NPAR 2004) is the classic thick-paint simulator with bump-mapped rendering. [SEARCH: titles and one-line descriptions from results; I did not read these papers.] I found nothing newer than 2021 that is packaged for the web. One search, so that is a gap, not proof.

## 4. Measured here: the same mixes through each method

Guide hexes for the 8 guide tubes, my picks for Phthalo and Viridian. Recipes 1 to 8 from the tube-train guide (pea = 1, half pea = 0.5, rice grain = 0.1, tiny dot = 0.03). The guide's result colours were chosen by eye when the guide was written, not measured from paint, so they are a target, not ground truth. [INFERENCE: measurement run with spectral.js 3.0.0 and mixbox 2.0.0.]

![Mixing comparison](mockups/shots/mixing-compare.png)

Average distance from the guide colour over the 8 recipes (OKLab × 100, lower is closer):

| Plain RGB | Mixbox | spectral.js as shipped | spectral.js with my parts fix | with fix plus fitted tinting strengths |
|---|---|---|---|---|
| 8.9 | 8.1 | 11.0 | 8.6 | 3.3 |

What this shows:

- Blue plus yellow: RGB gives khaki; Mixbox and spectral.js give green. All three paint models pass the basic test. [INFERENCE: measured]
- 10 White : 1 Phthalo: RGB, Mixbox and spectral.js as shipped all come out near white. Real Phthalo would turn that clear sky-blue. Only the per-tube tinting strength gets this right. [INFERENCE: measured, plus painter knowledge]
- Fitting strengths to the guide recipes takes the average distance from 8.6 to 3.3, but that number flatters it. It is measured on the same 8 colours it was fitted to, with 6 strengths, and those colours were picked by eye. [INFERENCE: measured]
- The fit loses the blues. "Top evening blue" (2 White, 1.5 Ultramarine, 0.5 Umber) gets closer by distance but turns grey, "Dark blue stripe" (1.5 Ultramarine, 1 Umber) turns brown (#3d382e against #233146), and Umber 1 : Ultramarine 1 comes out brown, not the near-black navy painters get. The fitted Umber strength (3) overpowers Ultramarine. Ultramarine and Umber is his main dark mix, so this has to be right before the app is trusted. [INFERENCE: measured]

Placeholder strengths in the mockups (White = 1), not to be trusted yet. Fitted: Yellow Pale 0.8, Ochre 0.6, Red Deep 2.5, Sienna 2.5, Umber 3, Ultramarine 1.5. Guesses, not fitted: Phthalo 3.5, Viridian Hue 3, Ivory Black 1.5 (2.5 made Black 1 : Ochre 2 near black; 1.5 gives the dark olive a Zorn mix should). [INFERENCE]

## 5. How paint apps draw wet, thick paint

- **Rebelle 8** (Escape Motions): oils and acrylics have an Impasto Depth control for how visible the stroke structure is, and a Gloss control for how strongly it catches light. RealShader lights thick paint with photos used as environment maps and runs on OpenGL. SoftShadows uses ray tracing so strokes cast shadows. [VERIFIED: Rebelle 8.2 manual, Visual Settings panel.] That is the same recipe as route C below: a height field, normals, gloss, and shadows.
- **Adobe Fresco** live oils: described as a pixel-based, physics-driven simulation; its oils never dry. [SEARCH: Adobe's help page refused my scripted fetch, so I could not read it.] No public detail on how height is rendered.
- **Procreate**: found no official description of wet oil or impasto rendering, only third-party brush packs. [SEARCH]

## 6. What this means for the app

**Mixing model: spectral.js with a tinting strength per tube.** [INFERENCE]
- It is the only option that lets each tube carry its own strength, and strength is the thing a beginner most needs the app to get right (Phthalo and Viridian Hue swamping everything).
- MIT, about 6 KB gzipped, current. Mixbox is 20 times larger and non-commercial only, and it still let Phthalo vanish into white.
- Always pass the square root of parts, as above.

**Getting tinting strength right for his 10 tubes.** [INFERENCE] Fitting to the guide's authored colours is a start, not an answer. The reliable way is a strength card from his own tubes: on one sheet, mix each tube with white at 1:1, 1:4 and 1:10, photograph it in daylight next to a grey card, and fit the ten strengths to those 30 swatches. The 101 lecture in his vault already suggests a three-stripe test per tube, so this extends something he may do anyway. The tube base colours should come from the same photo, since the guide hexes were picked by eye.

**Rendering: WebGL height field (route C).** Measured in WebKit 27.2 (Playwright's build of the Safari engine, on this Mac) on iPhone 14 and iPad Pro 11 profiles, and in Chromium. [INFERENCE: measured]

| | A Canvas 2D | B SVG filters | C WebGL |
|---|---|---|---|
| Mixed pile on screen vs its mixed colour (OKLab x 100, iPhone / iPad) | 1.1 / 1.2 | 10.2 / 9.5 | 1.7 / 2.6 |
| Redraw time in WebKit on this Mac (iPhone / iPad size) | 3 ms / 3 ms | 4 ms / 5 ms, plus filter painting the timer does not see | 33 ms / 49 to 53 ms |
| Looks like paint | Tidy but drawn: ridges read as pencil lines | Metallic, hard edges | Yes: gloss, relief, shadows, ridges that catch light |

- B fails on colour: lighting brightens every tube (Cad Red reads pink, Umber reads milk chocolate). A colour tool cannot show the wrong colour.
- C is the only route that reads as wet paint, which is the brief's ask, and after one fix (flat paint lit at 100%, it was 84%) it keeps colour within 2 to 3 units.
- C costs 30 to 50 ms per redraw on a Mac, so expect several times that on a phone. Fine for redraw on tap; dragging paint live would need the height maps built on the GPU instead of in 2D canvases. [INFERENCE for the phone estimate]
- All three routes blur with canvas shadows rather than `ctx.filter`, because iOS Safari support for `ctx.filter` is unclear (caniuse data says no for iOS; the WebKit bug is marked fixed with no version). Desktop WebKit 27.2 does report support. [SEARCH for caniuse; VERIFIED for desktop WebKit by test]
- Not yet tested on a real iPhone or iPad. Playwright's WebKit is the Safari engine but not iOS Safari itself.

**Things the brief and the sources disagree on.**
- The brief says a rectangular palette. The photos (27, 28, 31) and the live guide drawing show an oval acrylic palette with a thumb hole and a cut-in on the right. The mockups follow the photos and the drawing.
- The brief says to read `tube-train/build.py`. The copy on this Mac does not contain the "Set up your palette for Steps 6 to 8" drawing; the live page does. So the live page is newer than the source on this Mac, and rebuilding the guide from this `build.py` would drop the weekend palette section. The layout here comes from the live page.
- The live layout has 8 tubes (Phthalo Blue and Viridian Hue stay in the box). The mockups keep that order and put the other two at the far left, past Black. That placement is my choice.
