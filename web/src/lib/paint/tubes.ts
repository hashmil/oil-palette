// Types for the tube data below. Kept in this file with no imports, so the
// Node tools in ../../../../tools can load it directly (Node strips the types).
export type Palette = {
  outline: string;
  hole: { cx: number; cy: number; rx: number; ry: number };
  view: { x: number; y: number; w: number; h: number };
};
export type Tube = {
  id: string;
  name: string;
  short: string;
  hex: string;
  pigments: string;
  opacity: string;
  ts: number;
  hexSource: string;
};
export type Slot = { x: number; y: number; a: number; size: number };

// Tube data, palette outline and where each tube sits on the palette.
// Coordinates are in the 620 x 415 space of the "Set up your palette" drawing
// on pages.hashir.dev/tube-train (read 12 December 2026).

export const PALETTE: Palette = {
  // Outline copied from the live guide's palette drawing (sideways, thumb hole bottom right)
  outline:
    "M6.0 223.2 C5.8 210.7 6.8 194.7 10.2 181.2 C13.6 167.7 19.2 155.2 26.4 142.2 C33.6 129.2 42.9 115.0 53.4 103.2 C63.9 91.4 75.4 81.5 89.4 71.4 C103.4 61.3 120.4 50.9 137.4 42.6 C154.4 34.3 172.4 27.2 191.4 21.6 C210.4 16.0 231.4 11.6 251.4 9.0 C271.4 6.4 291.4 6.0 311.4 6.0 C331.4 6.0 351.4 7.3 371.4 9.0 C391.4 10.7 411.4 11.6 431.4 16.2 C451.4 20.8 473.9 29.1 491.4 36.6 C508.9 44.1 523.9 53.1 536.4 61.2 C548.9 69.3 558.9 78.1 566.4 85.2 C573.9 92.3 575.9 96.8 581.4 103.8 C586.9 110.8 594.4 118.8 599.4 127.2 C604.4 135.6 609.0 145.7 611.4 154.2 C613.8 162.7 614.5 170.7 613.8 178.2 C613.0 185.7 610.3 193.6 606.9 199.2 C603.5 204.8 597.6 209.0 593.4 211.8 C589.1 214.5 588.4 215.9 581.4 215.7 C574.4 215.4 561.4 211.7 551.4 210.3 C541.4 208.8 529.6 207.2 521.4 207.0 C513.1 206.8 507.0 207.6 501.9 209.4 C496.8 211.2 493.1 214.4 490.8 217.8 C488.4 221.2 487.7 225.4 487.8 229.8 C487.9 234.2 488.8 238.3 491.4 244.2 C494.0 250.1 499.4 258.2 503.4 265.2 C507.4 272.2 512.4 279.2 515.4 286.2 C518.4 293.2 520.5 300.7 521.4 307.2 C522.3 313.7 522.3 319.2 520.8 325.2 C519.3 331.2 517.3 336.7 512.4 343.2 C507.5 349.7 499.9 357.7 491.4 364.2 C482.9 370.7 472.4 377.1 461.4 382.2 C450.4 387.3 437.9 391.4 425.4 394.8 C412.9 398.2 400.4 400.3 386.4 402.3 C372.4 404.3 356.4 405.8 341.4 406.8 C326.4 407.9 311.4 408.5 296.4 408.6 C281.4 408.7 265.9 408.5 251.4 407.4 C236.9 406.3 222.4 404.3 209.4 402.0 C196.4 399.7 186.4 397.4 173.4 393.6 C160.4 389.8 145.9 385.6 131.4 379.2 C116.9 372.8 99.9 364.7 86.4 355.2 C72.9 345.7 60.4 333.2 50.4 322.2 C40.4 311.2 32.9 300.2 26.4 289.2 C19.9 278.2 14.8 267.2 11.4 256.2 C8.0 245.2 6.2 235.7 6.0 223.2 Z",
  hole: { cx: 407, cy: 269, rx: 43, ry: 29 },
  // The drawing area, with a margin for the palette's shadow
  view: { x: -18, y: -14, w: 656, h: 443 },
};

// Tinting strength (ts): 1 = Titanium White. Fitted by tools/fit-strengths.cjs so the mixing model
// reproduces the guides' 53 recipes (full and Zorn, both paintings), average error 3.2 (OKLab x 100).
// The guides' colours are Claude's estimates, not measured paint: treat these as estimates too.
// Viridian Hue (PG7) is held at 3; the guides only use tiny dots of it, too little to fit.
// Pigment codes and opacity: Winsor & Newton Winton composition table,
// uk.winsornewton.com/pages/winton-oil-colour (read 12 December 2026).
export const TUBES: Tube[] = [
  {
    id: "titanium-white",
    name: "Titanium White",
    short: "White",
    hex: "#f8f6f0",
    pigments: "PW4, PW6",
    opacity: "Opaque",
    ts: 1,
    hexSource: "guide",
  },
  {
    id: "cad-yellow-pale-hue",
    name: "Cadmium Yellow Pale Hue",
    short: "Yellow Pale",
    hex: "#f2d14b",
    pigments: "PY74",
    opacity: "Opaque",
    ts: 1.2,
    hexSource: "guide",
  },
  {
    id: "yellow-ochre",
    name: "Yellow Ochre",
    short: "Ochre",
    hex: "#c7963e",
    pigments: "PY42",
    opacity: "Opaque",
    ts: 0.8,
    hexSource: "guide",
  },
  {
    id: "cad-red-deep-hue",
    name: "Cadmium Red Deep Hue",
    short: "Red Deep",
    hex: "#a62824",
    pigments: "PO36, PR170",
    opacity: "Opaque",
    ts: 1,
    hexSource: "guide",
  },
  {
    id: "burnt-sienna",
    name: "Burnt Sienna",
    short: "B. Sienna",
    hex: "#9a4424",
    pigments: "PR101",
    opacity: "Transparent",
    ts: 2,
    hexSource: "guide",
  },
  {
    id: "burnt-umber",
    name: "Burnt Umber",
    short: "B. Umber",
    hex: "#4b3021",
    pigments: "PBr7",
    opacity: "Opaque",
    ts: 2.5,
    hexSource: "guide",
  },
  {
    id: "french-ultramarine",
    name: "French Ultramarine",
    short: "Ultramarine",
    hex: "#233978",
    pigments: "PB29",
    opacity: "Transparent",
    ts: 2,
    hexSource: "guide",
  },
  {
    id: "phthalo-blue",
    name: "Phthalo Blue",
    short: "Phthalo",
    hex: "#0f4f73",
    pigments: "PB15",
    opacity: "Transparent",
    ts: 8,
    hexSource: "guide",
  },
  {
    id: "viridian-hue",
    name: "Viridian Hue",
    short: "Viridian",
    hex: "#1c6c59",
    pigments: "PG7",
    opacity: "Transparent",
    ts: 3,
    hexSource: "guide",
  },
  {
    id: "ivory-black",
    name: "Ivory Black",
    short: "Black",
    hex: "#1c1d1f",
    pigments: "PBk9",
    opacity: "Opaque",
    ts: 2.5,
    hexSource: "guide",
  },
];

// Where each tube goes. The guide's 8 keep its order from the left:
// Black, Ultramarine, Umber, Sienna, Ochre, Red, Yellow Pale, then White set apart on the right.
// Viridian and Phthalo are not on the guide drawing; they go at the far left, past Black,
// because the guide keeps them in the box and they are the strongest stainers.
export const SLOTS: Record<string, Slot> = {
  "viridian-hue": { x: 36, y: 236, a: 100, size: 0.8 },
  "phthalo-blue": { x: 50, y: 172, a: 70, size: 0.8 },
  "ivory-black": { x: 88, y: 114, a: 50, size: 1 },
  "french-ultramarine": { x: 140, y: 74, a: 35, size: 1 },
  "burnt-umber": { x: 198, y: 46, a: 15, size: 1 },
  "burnt-sienna": { x: 260, y: 32, a: 5, size: 1 },
  "yellow-ochre": { x: 324, y: 28, a: -5, size: 1.25 },
  "cad-red-deep-hue": { x: 390, y: 32, a: -12, size: 1 },
  "cad-yellow-pale-hue": { x: 452, y: 48, a: -25, size: 1 },
  "titanium-white": { x: 548, y: 140, a: -60, size: 2.1 },
};
