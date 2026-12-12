// What the app shows, worked out from its state. No React and no DOM here.
import {
  PAINTING,
  palKey,
  type GuideColour,
  type GuidePalette,
  type Painting,
} from "./paintings";
import { mixParts, TUBE, type MixPart, type PileInput } from "./scene";
import { TUBES } from "./tubes";

export const STORE = "oil-palette-v1";

export type CustomPile = { id: string; name: string; parts: MixPart[] };
export type Layout = "number" | "group";

/** Kept in localStorage under STORE, same shape as the plain-JS app. */
export type Saved = {
  painting: string;
  palette: string;
  layout: Layout;
  custom: Record<string, CustomPile[]>;
  extras: Record<string, string[]>;
};

/** Where we are: a painting and one of its palettes, or free mixing. */
export type Place = { painting: string; palette: string };

export function loadSaved(): Partial<Saved> {
  try {
    return (JSON.parse(localStorage.getItem(STORE) ?? "null") ??
      {}) as Partial<Saved>;
  } catch {
    return {};
  }
}

export function storeSaved(s: Saved) {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    // private mode or full: the app still works for this visit
  }
}

export const placeKey = (p: Place) =>
  p.painting === "free" ? "free" : p.painting + "/" + p.palette;
export const placePath = (p: Place) => "/" + placeKey(p);

export const guideOf = (p: Place): Painting | undefined => PAINTING[p.painting];
export const paletteOf = (p: Place): GuidePalette | undefined =>
  guideOf(p)?.palettes[p.palette];
export const guideColours = (p: Place): GuideColour[] =>
  paletteOf(p)?.colours ?? [];

/** An old hash link (#tube-train/zorn, #free) as a place, or null. */
export function placeFromHash(hash: string): Place | null {
  const [painting, palette] = hash.replace(/^#/, "").split("/");
  if (painting === "free") return { painting, palette: "full" };
  if (painting && Object.hasOwn(PAINTING, painting))
    return { painting, palette: palKey(painting, palette) };
  return null;
}

// Palette labels come from the guide data: short for the picker ("Zorn (4 tubes)"), name for sentences.
// On narrow screens the tube count in brackets is dropped.
export function palShort(g: Painting, k: string, narrow: boolean) {
  const pal = g.palettes[k];
  const t = pal.short || pal.name;
  return narrow ? t.replace(/\s*\(.*\)$/, "") : t;
}

// Tubes the guide's recipes need, in palette order
export function neededTubes(p: Place): string[] {
  if (p.painting === "free") return [];
  const set = new Set(["titanium-white"]);
  guideColours(p).forEach((c) =>
    c.parts.forEach((q) => q.tube && set.add(q.tube)),
  );
  return TUBES.map((t) => t.id).filter((id) => set.has(id));
}

export function extrasFor(p: Place, extras: Saved["extras"]): string[] {
  return (
    extras[placeKey(p)] ?? (p.painting === "free" ? TUBES.map((t) => t.id) : [])
  );
}

export function tubesOnPalette(
  p: Place,
  extras: Saved["extras"],
  custom: CustomPile[],
): string[] {
  const set = new Set([...neededTubes(p), ...extrasFor(p, extras)]);
  custom.forEach((c) => c.parts.forEach((q) => set.add(q.tube)));
  return TUBES.map((t) => t.id).filter((id) => set.has(id));
}

export type Pile = PileInput &
  ({ kind: "guide"; data: GuideColour } | { kind: "custom"; data: CustomPile });

// Guide colours: the guide's own result colour (what he matches his knife against).
// Mixes made in the app: worked out with spectral.js.
export function pileList(p: Place, custom: CustomPile[]): Pile[] {
  const cols = guideColours(p);
  const byN = Object.fromEntries(cols.map((c) => [c.n, c]));
  const hexOf = (c: GuideColour): string =>
    c.result || mixParts(c.parts.map((q) => ({ tube: q.tube!, parts: q.v })));
  const key = placeKey(p);
  const g: Pile[] = cols.map((c) => {
    // streaks only for ingredients that make up a real share of the pile
    const tot = c.parts.reduce((s, q) => s + q.v, 0);
    return {
      id: key + "#" + c.n,
      kind: "guide",
      label: c.n || "S",
      colour: hexOf(c),
      data: c,
      group: c.group,
      inputs: c.parts
        .filter((q) => q.v / tot >= 0.12)
        .map((q) =>
          q.tube
            ? TUBE[q.tube].hex
            : byN[q.colour!]
              ? hexOf(byN[q.colour!])
              : "#888888",
        ),
    };
  });
  const m: Pile[] = custom.map((c, i) => ({
    id: c.id,
    kind: "custom",
    label: "M" + (i + 1),
    colour: mixParts(c.parts),
    data: c,
    group: "mine",
    inputs: c.parts.filter((q) => q.parts > 0).map((q) => TUBE[q.tube].hex),
  }));
  return [...g, ...m];
}

// Whole-number shares that add up to 100 (largest remainder), as the guides show them
export function shares(vals: number[]): string[] {
  const tot = vals.reduce((a, b) => a + b, 0) || 1;
  const raw = vals.map((v) => (100 * v) / tot),
    out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - Math.floor(r), i])
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => {
      if (left > 0) {
        out[i]++;
        left--;
      }
    });
  return out.map((v) => (v < 1 ? "under 1%" : v + "%"));
}

export const ratio = (parts: MixPart[]) =>
  parts
    .filter((p) => p.parts > 0)
    .map(
      (p) =>
        `${p.parts} ${p.parts === 1 ? "part" : "parts"} ${TUBE[p.tube].short}`,
    )
    .join(" : ");

export function toJSON(p: Place, tubes: string[], custom: CustomPile[]) {
  return {
    app: "oil-palette",
    version: 2,
    painting: p.painting,
    palette: p.painting === "free" ? undefined : p.palette,
    tubes,
    piles: custom.map((c) => ({
      name: c.name,
      parts: c.parts.map((q) => ({ tube: q.tube, parts: q.parts })),
    })),
  };
}

/** Reads palette JSON, also when an AI wrapped it in chatter. Throws if it is not. */
export function parseImport(raw: string, stamp: string) {
  const d = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  const place: Place =
    typeof d.painting === "string" &&
    (Object.hasOwn(PAINTING, d.painting) || d.painting === "free")
      ? { painting: d.painting, palette: palKey(d.painting, d.palette) }
      : { painting: "free", palette: "full" };
  const tubes: string[] = (Array.isArray(d.tubes) ? d.tubes : []).filter(
    (id: string) => Object.hasOwn(TUBE, id),
  );
  const piles: CustomPile[] = (Array.isArray(d.piles) ? d.piles : [])
    .map(
      (
        q: { name?: string; parts?: { tube: string; parts: number }[] },
        i: number,
      ) => ({
        id: "m" + stamp + i,
        name: q.name || "Mix",
        parts: (q.parts || [])
          .filter((r) => Object.hasOwn(TUBE, r.tube) && r.parts > 0)
          .map((r) => ({ tube: r.tube, parts: Math.round(r.parts) || 1 })),
      }),
    )
    .filter((q: CustomPile) => q.parts.length);
  return { place, tubes, piles };
}

export function aiPrompt(p: Place, json: unknown): string {
  const g = guideOf(p);
  const pal = paletteOf(p);
  const context =
    g && pal
      ? `I am painting "${g.title}" (guide: ${g.url}) on the ${pal.name}${pal.about ? ` (${pal.about.replace(/\.$/, "")})` : ""}. The guide already gives me these colours:\n${guideColours(
          p,
        )
          .filter((c) => c.n)
          .map((c) => `- Colour ${c.n}: ${c.name}`)
          .join("\n")}\n\n`
      : "";
  return `I paint in oils and plan my palette in a small web app. ${context}Please suggest extra mixes and answer with JSON only, in exactly this shape:

{
  "app": "oil-palette",
  "version": 2,
  "painting": "${p.painting}",${g ? `\n  "palette": "${p.palette}",` : ""}
  "tubes": ["tube ids to squeeze out, from the list below"],
  "piles": [
    { "name": "what the mix is for", "parts": [ { "tube": "tube id", "parts": 3 }, { "tube": "tube id", "parts": 1 } ] }
  ]
}

"parts" are whole-number ratios by volume, like 3 parts white to 1 part ochre. Use only these tube ids (Winsor & Newton Winton oils):
${TUBES.map((t) => `- ${t.id}: ${t.name} (${t.pigments}, ${t.opacity.toLowerCase()})`).join("\n")}

Phthalo Blue and Viridian Hue are very strong, so use them in small parts. My current palette is:
${JSON.stringify(json, null, 2)}

What I want to mix: [describe it here]`;
}
