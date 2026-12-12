// Builds the paint geometry once, so the renderer and the tap test use exactly the same blobs.
// A blob = outline polygon + colour + streaks (mixed piles) + ridge lines.
// Ported from the plain-JS app; the maths is unchanged, so shapes, slots and colours match.
import * as spectral from "spectral.js";

import { PALETTE, SLOTS, TUBES, type Slot, type Tube } from "./tubes";

export const TUBE: Record<string, Tube> = Object.fromEntries(
  TUBES.map((t) => [t.id, t]),
);

type Pt = [number, number];
export type Streak = { pts: Pt[]; colour: string; width: number };
export type Blob = {
  outline: Pt[];
  ridges: Pt[][];
  streaks: Streak[];
  height: number;
  flat: number;
  angle?: number;
  R?: number;
  key: string;
  ref: string;
  kind: "tube" | "pile";
  colour: string;
  x: number;
  y: number;
  selected: boolean;
  label?: string | number;
  group?: string;
};
export type Label = { text: string; x: number; y: number };
export type Scene = {
  blobs: Blob[];
  R: number;
  labels: Label[];
  missing: number;
};
export type MixPart = { tube: string; parts: number };
export type PileInput = {
  id: string;
  label: string | number;
  colour: string;
  inputs: string[];
  group?: string;
};
export type SceneState = {
  tubes: string[];
  piles: PileInput[];
  selected: Set<string>;
  turned: boolean;
  layout: "number" | "group";
  groups: { id: string; label: string; short: string }[];
};

function rng(seedStr: string) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const rot = (x: number, y: number, a: number): Pt => [
  x * Math.cos(a) - y * Math.sin(a),
  x * Math.sin(a) + y * Math.cos(a),
];

// Paint mixing: spectral.js (Kubelka-Munk). spectral.js squares the factor,
// so we pass the square root of the parts to keep "3 parts" meaning 3 parts.
export function mixParts(parts: MixPart[]): string {
  const live = parts.filter((p) => p.parts > 0);
  if (!live.length) return "#888888";
  if (live.length === 1) return TUBE[live[0].tube].hex;
  const args = live.map((p): [spectral.Color, number] => {
    const c = new spectral.Color(TUBE[p.tube].hex);
    c.tintingStrength = TUBE[p.tube].ts;
    return [c, Math.sqrt(p.parts)];
  });
  return spectral
    .mix(...args)
    .toString()
    .toLowerCase();
}

// Plain RGB average, for comparison only
export function rgbParts(parts: MixPart[]): string {
  const live = parts.filter((p) => p.parts > 0);
  const tot = live.reduce((s, p) => s + p.parts, 0) || 1;
  const acc = [0, 0, 0];
  live.forEach((p) => {
    const h = TUBE[p.tube].hex;
    [1, 3, 5].forEach(
      (o, i) => (acc[i] += (parseInt(h.slice(o, o + 2), 16) * p.parts) / tot),
    );
  });
  return (
    "#" + acc.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")
  );
}

type Shape = Omit<
  Blob,
  "key" | "ref" | "kind" | "colour" | "x" | "y" | "selected"
>;

// A tube squeeze: slightly elongated, lumpy, with a few lines from the nozzle running along it
function dab(id: string, slot: Slot): Shape {
  const r = rng(id);
  const s = slot.size;
  const len = 20 * Math.sqrt(s),
    wid = 14 * Math.sqrt(s);
  const a = (slot.a * Math.PI) / 180;
  const ph1 = r() * 6.28,
    ph2 = r() * 6.28,
    ph3 = r() * 6.28;
  const outline: Pt[] = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    let k =
      1 +
      0.09 * Math.sin(2 * t + ph1) +
      0.07 * Math.sin(3 * t + ph2) +
      0.04 * Math.sin(5 * t + ph3);
    if (Math.cos(t) > 0.6) k *= 1 + 0.18 * (Math.cos(t) - 0.6); // a little tail where the tube lifted off
    const [x, y] = rot(Math.cos(t) * len * k, Math.sin(t) * wid * k, a);
    outline.push([slot.x + x, slot.y + y]);
  }
  const ridges: Pt[][] = [];
  const n = s > 1.5 ? 5 : 3;
  for (let j = 0; j < n; j++) {
    const off = ((j - (n - 1) / 2) / n + (r() - 0.5) * 0.25) * wid * 1.3;
    const u0 = -0.85 + r() * 0.35,
      u1 = 0.85 - r() * 0.45;
    const pts: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = u0 + ((u1 - u0) * i) / 10;
      const [x, y] = rot(
        u * len,
        off * (1 - 0.35 * u * u) + Math.sin(u * 3 + j * 1.7) * 1.6,
        a,
      );
      pts.push([slot.x + x, slot.y + y]);
    }
    ridges.push(pts);
  }
  return { outline, ridges, streaks: [], height: 1, flat: 0 };
}

// White gets several squeezes heaped together, like the 6 peas the guide asks for
function whiteHeap(id: string, slot: Slot): Shape[] {
  return [
    dab(id + "a", { x: slot.x - 8, y: slot.y - 10, a: slot.a, size: 1.5 }),
    dab(id + "b", { x: slot.x + 10, y: slot.y + 4, a: slot.a + 25, size: 1.5 }),
    dab(id + "c", { x: slot.x - 4, y: slot.y + 18, a: slot.a - 30, size: 1.2 }),
  ];
}

// Mix plain colours (hex) with spectral.js, all at tinting strength 1. Used for streaks only.
export function mixHex(list: [string, number][]): string {
  return spectral
    .mix(
      ...list.map(([h, n]): [spectral.Color, number] => [
        new spectral.Color(h),
        Math.sqrt(n),
      ]),
    )
    .toString()
    .toLowerCase();
}

// A knife-mixed pile: flatter, wider, one straight scraped edge, streaks of what went into it
function pile(
  id: string,
  slot: { x: number; y: number },
  R: number,
  colour: string,
  inputs: string[],
): Shape {
  const r = rng(id);
  const a = (r() - 0.5) * 0.6; // close to level, so neighbours do not overlap
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  const outline: Pt[] = [];
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const k =
      1 +
      0.1 * Math.sin(2 * t + ph[0]) +
      0.08 * Math.sin(3 * t + ph[1]) +
      0.05 * Math.sin(6 * t + ph[2]);
    const x = Math.cos(t) * R * 1.25 * k;
    let y = Math.sin(t) * R * 0.8 * k;
    if (y < -R * 0.55) y = -R * 0.55 + (y + R * 0.55) * 0.15; // the scraped edge
    const p = rot(x, y, a);
    outline.push([slot.x + p[0], slot.y + p[1]]);
  }
  // Streaks: bands where each ingredient is not fully mixed in yet
  const streaks: Streak[] = [];
  inputs.forEach((h, j) => {
    let tint: string;
    try {
      tint = mixHex([
        [colour, 5],
        [h, 1],
      ]);
    } catch {
      tint = colour;
    }
    const n = R > 24 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const off = (r() - 0.5) * R * 1.2;
      const pts: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = -1.1 + (2.2 * i) / 12;
        const q = rot(
          u * R * 1.2,
          off + Math.sin(u * 4 + j * 2 + k) * R * 0.08,
          a,
        );
        pts.push([slot.x + q[0], slot.y + q[1]]);
      }
      streaks.push({ pts, colour: tint, width: ((1.5 + r() * 2.5) * R) / 36 });
    }
  });
  // Knife ridges: parallel, slightly wavy lines across the pile
  const ridges: Pt[][] = [];
  const gap = Math.max(3.4, (4.2 * R) / 36);
  const rows = Math.floor((R * 0.75) / gap);
  for (let j = -rows; j <= rows; j++) {
    if (r() < 0.3) continue;
    const s0 = -1.2 + r() * 0.6,
      s1 = 1.2 - r() * 0.6;
    const pts: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const u = s0 + ((s1 - s0) * i) / 14;
      const q = rot(
        u * R * 1.25,
        j * gap + (r() - 0.5) * 1.5 + Math.sin(u * 5 + j) * 1.1,
        a,
      );
      pts.push([slot.x + q[0], slot.y + q[1]]);
    }
    ridges.push(pts);
  }
  return { outline, ridges, streaks, height: 0.7, flat: 1, angle: a, R };
}

function pointIn(poly: Pt[], x: number, y: number) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      c = !c;
  }
  return c;
}

// The palette outline as a polygon, sampled once from the SVG path (needs the DOM)
let outlinePoly: Pt[] | null = null;
function paletteOutline(): Pt[] {
  if (outlinePoly) return outlinePoly;
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", PALETTE.outline);
  const L = p.getTotalLength();
  const poly: Pt[] = [];
  for (let i = 0; i < 240; i++) {
    const q = p.getPointAtLength((L * i) / 240);
    poly.push([q.x, q.y]);
  }
  return (outlinePoly = poly);
}
function edgeDist(poly: Pt[], x: number, y: number) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [x1, y1] = poly[j],
      [x2, y2] = poly[i];
    const dx = x2 - x1,
      dy = y2 - y1,
      t = Math.max(
        0,
        Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)),
      );
    d = Math.min(d, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
  }
  return d;
}

type XY = { x: number; y: number };

// All open mixing spots for a pile size R, as rows in reading order on screen.
// Flat: rows run across. Turned (palette stood on its side): rows are the palette's columns, top to bottom.
function gridRows(
  R: number,
  tubes: string[],
  turned: boolean,
  roomy: boolean,
): XY[][] {
  const poly = paletteOutline(),
    h = PALETTE.hole;
  const sx = (roomy ? (turned ? 3.9 : 3.15) : 3.0) * R,
    sy = (roomy && !turned ? 2.6 : 2.05) * R,
    slots: XY[] = [];
  for (let y = 70 + R; y < 400; y += sy) {
    for (let x = 30 + R * 1.3; x < 600; x += sx) {
      if (!pointIn(poly, x, y) || edgeDist(poly, x, y) < R * 1.35 + 6) continue;
      if (
        ((x - h.cx) / (h.rx + R * 1.45 + 8)) ** 2 +
          ((y - h.cy) / (h.ry + R * 0.95 + 8)) ** 2 <
        1
      )
        continue;
      if (
        tubes.some((id) => {
          const s = SLOTS[id];
          const big = id === "titanium-white";
          return Math.hypot((x - s.x) / 1.2, y - s.y) < (big ? 48 : 26) + R;
        })
      )
        continue;
      slots.push({ x, y });
    }
  }
  const rowKey = turned
    ? (q: XY) => -Math.round(q.x)
    : (q: XY) => Math.round(q.y);
  const along = turned ? (q: XY) => q.y : (q: XY) => q.x;
  const rows = new Map<number, XY[]>();
  slots.forEach((q) => {
    const k = rowKey(q);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k)!.push(q);
  });
  return [...rows.keys()]
    .sort((p, q) => p - q)
    .map((k) => rows.get(k)!.sort((p, q) => along(p) - along(q)));
}

type Slots = { R: number; slots: XY[] };
type GroupSlots = Slots & { starts: number[] };

// Numbered layout: n spots in reading order, as big as will fit
const slotCache: Record<string, Slots | GroupSlots> = {};
export function pileSlots(n: number, tubes: string[], turned: boolean): Slots {
  const key = n + ":" + tubes.join(",") + ":" + !!turned;
  if (slotCache[key]) return slotCache[key];
  let best: Slots = { R: 14, slots: [] };
  for (let R = 34; R >= 14; R -= 2) {
    const slots = gridRows(R, tubes, turned, false).flat();
    if (slots.length >= n) {
      best = { R, slots };
      break;
    }
    if (slots.length > best.slots.length) best = { R, slots };
  }
  best = { R: best.R, slots: best.slots.slice(0, n) };
  return (slotCache[key] = best);
}

// Grouped layout: each group starts on a new row, with room above it for a caption
function groupSlots(
  sizes: number[],
  tubes: string[],
  turned: boolean,
): GroupSlots {
  const key = "g" + sizes.join(".") + ":" + tubes.join(",") + ":" + !!turned;
  if (slotCache[key]) return slotCache[key] as GroupSlots;
  let found: GroupSlots | null = null;
  for (let R = 34; R >= 12 && !found; R -= 2) {
    const rows = gridRows(R, tubes, turned, true);
    const out: XY[] = [],
      starts: number[] = [];
    let r = 0,
      ok = true;
    for (const n of sizes) {
      if (r >= rows.length) {
        ok = false;
        break;
      }
      starts.push(out.length);
      let left = n;
      while (left > 0 && r < rows.length) {
        const take = rows[r].slice(0, left);
        out.push(...take);
        left -= take.length;
        r++;
      }
      if (left > 0) {
        ok = false;
        break;
      }
    }
    if (ok) found = { R, slots: out, starts };
  }
  if (!found) {
    const f = pileSlots(
      sizes.reduce((a, b) => a + b, 0),
      tubes,
      turned,
    );
    found = { ...f, starts: [] };
  }
  return (slotCache[key] = found);
}

export function build(state: SceneState): Scene {
  const blobs: Blob[] = [];
  state.tubes.forEach((id) => {
    const t = TUBE[id],
      slot = SLOTS[id];
    if (!t || !slot) return;
    const list =
      id === "titanium-white" ? whiteHeap(id, slot) : [dab(id, slot)];
    list.forEach((b, i) =>
      blobs.push({
        ...b,
        key: id + i,
        ref: id,
        kind: "tube",
        colour: t.hex,
        x: slot.x,
        y: slot.y,
        selected: state.selected.has(id),
      }),
    );
  });
  let piles = state.piles,
    R: number,
    slots: XY[];
  const labels: Label[] = [];
  const groups = (state.groups || []).concat([
    { id: "mine", label: "Your mixes", short: "Your mixes" },
  ]);
  if (state.layout === "group" && piles.length) {
    const idx = (id: string | undefined) => {
      const i = groups.findIndex((g) => g.id === id);
      return i < 0 ? groups.length : i;
    };
    piles = piles
      .map((p, i) => ({ p, i }))
      .sort((a, b) => idx(a.p.group) - idx(b.p.group) || a.i - b.i)
      .map((o) => o.p);
    const runs: { id: string; n: number }[] = [];
    piles.forEach((p) => {
      const last = runs[runs.length - 1];
      if (last && last.id === (p.group || "other")) last.n++;
      else runs.push({ id: p.group || "other", n: 1 });
    });
    const res = groupSlots(
      runs.map((g) => g.n),
      state.tubes,
      state.turned,
    );
    ({ R, slots } = res);
    res.starts.forEach((s, gi) => {
      const q = res.slots[s];
      if (!q) return;
      const g = groups.find((x) => x.id === runs[gi].id);
      const text = g ? g.short : runs[gi].id;
      // caption sits just above the group's first pile on screen
      labels.push(
        state.turned
          ? { text, x: q.x + R * 1.62, y: q.y - R * 0.75 }
          : { text, x: q.x - R * 1.25, y: q.y - R * 1.02 },
      );
    });
  } else {
    ({ R, slots } = pileSlots(piles.length, state.tubes, state.turned));
  }
  piles.forEach((p, i) => {
    const slot = slots[i] || { x: 300, y: 200 };
    const b = pile(p.id, slot, R, p.colour, p.inputs);
    blobs.push({
      ...b,
      key: p.id,
      ref: p.id,
      kind: "pile",
      label: p.label,
      group: p.group,
      colour: p.colour,
      x: slot.x,
      y: slot.y,
      selected: state.selected.has(p.id),
    });
  });
  return {
    blobs,
    R,
    labels,
    missing: Math.max(0, piles.length - slots.length),
  };
}

export function hit(scene: Scene, x: number, y: number): Blob | null {
  for (let i = scene.blobs.length - 1; i >= 0; i--) {
    const b = scene.blobs[i];
    if (pointIn(b.outline, x, y)) return b;
  }
  // generous touch target: nearest blob centre within 22 units
  let best: Blob | null = null,
    bd = 22;
  scene.blobs.forEach((b) => {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bd) {
      bd = d;
      best = b;
    }
  });
  return best;
}
