// Builds the paint geometry once, so all three renderers draw exactly the same blobs.
// A blob = outline polygon + colour + streaks (mixed piles) + ridge lines.

(function () {
  const TUBE = Object.fromEntries(TUBES.map(t => [t.id, t]));

  function rng(seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

  // Paint mixing: spectral.js (Kubelka-Munk). spectral.js squares the factor,
  // so we pass the square root of the parts to keep "3 parts" meaning 3 parts.
  function mixParts(parts) {
    const live = parts.filter(p => p.parts > 0);
    if (!live.length) return '#888888';
    if (live.length === 1) return TUBE[live[0].tube].hex;
    const args = live.map(p => {
      const c = new spectral.Color(TUBE[p.tube].hex);
      c.tintingStrength = TUBE[p.tube].ts;
      return [c, Math.sqrt(p.parts)];
    });
    return spectral.mix(...args).toString().toLowerCase();
  }

  // Plain RGB average, for comparison only
  function rgbParts(parts) {
    const live = parts.filter(p => p.parts > 0);
    const tot = live.reduce((s, p) => s + p.parts, 0) || 1;
    const acc = [0, 0, 0];
    live.forEach(p => { const h = TUBE[p.tube].hex; [1, 3, 5].forEach((o, i) => acc[i] += parseInt(h.slice(o, o + 2), 16) * p.parts / tot); });
    return '#' + acc.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  }

  // A tube squeeze: slightly elongated, lumpy, with a few lines from the nozzle running along it
  function dab(id, slot) {
    const r = rng(id);
    const s = slot.size;
    const len = 20 * Math.sqrt(s), wid = 14 * Math.sqrt(s);
    const a = slot.a * Math.PI / 180;
    const ph1 = r() * 6.28, ph2 = r() * 6.28, ph3 = r() * 6.28;
    const outline = [];
    for (let i = 0; i < 48; i++) {
      const t = i / 48 * Math.PI * 2;
      let k = 1 + 0.09 * Math.sin(2 * t + ph1) + 0.07 * Math.sin(3 * t + ph2) + 0.04 * Math.sin(5 * t + ph3);
      if (Math.cos(t) > 0.6) k *= 1 + 0.18 * (Math.cos(t) - 0.6); // a little tail where the tube lifted off
      const [x, y] = rot(Math.cos(t) * len * k, Math.sin(t) * wid * k, a);
      outline.push([slot.x + x, slot.y + y]);
    }
    const ridges = [];
    const n = s > 1.5 ? 5 : 3;
    for (let j = 0; j < n; j++) {
      const off = ((j - (n - 1) / 2) / n + (r() - 0.5) * 0.25) * wid * 1.3;
      const u0 = -0.85 + r() * 0.35, u1 = 0.85 - r() * 0.45;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const u = u0 + (u1 - u0) * i / 10;
        const [x, y] = rot(u * len, off * (1 - 0.35 * u * u) + Math.sin(u * 3 + j * 1.7) * 1.6, a);
        pts.push([slot.x + x, slot.y + y]);
      }
      ridges.push(pts);
    }
    return { outline, ridges, streaks: [], height: 1, flat: 0 };
  }

  // White gets several squeezes heaped together, like the 6 peas the guide asks for
  function whiteHeap(id, slot) {
    const parts = [
      dab(id + 'a', { x: slot.x - 8, y: slot.y - 10, a: slot.a, size: 1.5 }),
      dab(id + 'b', { x: slot.x + 10, y: slot.y + 4, a: slot.a + 25, size: 1.5 }),
      dab(id + 'c', { x: slot.x - 4, y: slot.y + 18, a: slot.a - 30, size: 1.2 })
    ];
    return { sub: parts };
  }

  // Mix plain colours (hex) with spectral.js, all at tinting strength 1. Used for streaks only.
  function mixHex(list) {
    return spectral.mix(...list.map(([h, n]) => [new spectral.Color(h), Math.sqrt(n)])).toString().toLowerCase();
  }

  // A knife-mixed pile: flatter, wider, one straight scraped edge, streaks of what went into it
  function pile(id, slot, R, colour, inputs) {
    const r = rng(id);
    const a = (r() - 0.5) * 0.6; // close to level, so neighbours do not overlap
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    const outline = [];
    for (let i = 0; i < 64; i++) {
      const t = i / 64 * Math.PI * 2;
      let k = 1 + 0.1 * Math.sin(2 * t + ph[0]) + 0.08 * Math.sin(3 * t + ph[1]) + 0.05 * Math.sin(6 * t + ph[2]);
      let x = Math.cos(t) * R * 1.25 * k, y = Math.sin(t) * R * 0.8 * k;
      if (y < -R * 0.55) y = -R * 0.55 + (y + R * 0.55) * 0.15; // the scraped edge
      const p = rot(x, y, a);
      outline.push([slot.x + p[0], slot.y + p[1]]);
    }
    // Streaks: bands where each ingredient is not fully mixed in yet
    const streaks = [];
    inputs.forEach((h, j) => {
      let tint;
      try { tint = mixHex([[colour, 5], [h, 1]]); } catch (e) { tint = colour; }
      const n = R > 24 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const off = (r() - 0.5) * R * 1.2;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const u = -1.1 + 2.2 * i / 12;
          const q = rot(u * R * 1.2, off + Math.sin(u * 4 + j * 2 + k) * R * 0.08, a);
          pts.push([slot.x + q[0], slot.y + q[1]]);
        }
        streaks.push({ pts, colour: tint, width: (1.5 + r() * 2.5) * R / 36 });
      }
    });
    // Knife ridges: parallel, slightly wavy lines across the pile
    const ridges = [];
    const gap = Math.max(3.4, 4.2 * R / 36);
    const rows = Math.floor(R * 0.75 / gap);
    for (let j = -rows; j <= rows; j++) {
      if (r() < 0.3) continue;
      const s0 = -1.2 + r() * 0.6, s1 = 1.2 - r() * 0.6;
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const u = s0 + (s1 - s0) * i / 14;
        const q = rot(u * R * 1.25, j * gap + (r() - 0.5) * 1.5 + Math.sin(u * 5 + j) * 1.1, a);
        pts.push([slot.x + q[0], slot.y + q[1]]);
      }
      ridges.push(pts);
    }
    return { outline, ridges, streaks, height: 0.7, flat: 1, angle: a, R };
  }

  function pointIn(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  // The palette outline as a polygon, sampled once from the SVG path
  let outlinePoly = null;
  function paletteOutline() {
    if (outlinePoly) return outlinePoly;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', PALETTE.outline);
    const L = p.getTotalLength();
    outlinePoly = [];
    for (let i = 0; i < 240; i++) { const q = p.getPointAtLength(L * i / 240); outlinePoly.push([q.x, q.y]); }
    return outlinePoly;
  }
  function edgeDist(poly, x, y) {
    let d = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [x1, y1] = poly[j], [x2, y2] = poly[i];
      const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
      d = Math.min(d, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
    }
    return d;
  }

  // Find n mixing spots in the open middle of the palette, as big as will fit.
  const slotCache = {};
  function pileSlots(n, tubes, turned) {
    const key = n + ':' + tubes.join(',') + ':' + !!turned;
    if (slotCache[key]) return slotCache[key];
    const poly = paletteOutline(), h = PALETTE.hole;
    let best = { R: 14, slots: [] };
    for (let R = 34; R >= 14; R -= 2) {
      const sx = 3.0 * R, sy = 2.05 * R, slots = [];
      for (let row = 0, y = 70 + R; y < 400; row++, y += sy) {
        for (let x = 30 + R * 1.3; x < 600; x += sx) {
          if (!pointIn(poly, x, y) || edgeDist(poly, x, y) < R * 1.35 + 6) continue;
          if (((x - h.cx) / (h.rx + R * 1.45 + 8)) ** 2 + ((y - h.cy) / (h.ry + R * 0.95 + 8)) ** 2 < 1) continue;
          if (tubes.some(id => { const s = SLOTS[id]; const big = id === 'titanium-white'; return Math.hypot((x - s.x) / 1.2, y - s.y) < (big ? 48 : 26) + R; })) continue;
          slots.push({ x, y });
        }
      }
      if (slots.length >= n) { best = { R, slots }; break; }
      if (slots.length > best.slots.length) best = { R, slots };
    }
    // number them in reading order on screen: rows across when flat, and down the turned palette's columns
    const order = turned ? (p, q) => Math.round(q.x - p.x) || p.y - q.y : (p, q) => Math.round(p.y - q.y) || p.x - q.x;
    best.slots = best.slots.sort(order).slice(0, n);
    return (slotCache[key] = best);
  }

  // state.tubes: tube ids on the palette. state.piles: [{ id, label, colour, inputs: [hex] }]
  function build(state) {
    const blobs = [];
    state.tubes.forEach(id => {
      const t = TUBE[id], slot = SLOTS[id];
      if (!t || !slot) return;
      const g = id === 'titanium-white' ? whiteHeap(id, slot) : dab(id, slot);
      const list = g.sub || [g];
      list.forEach((b, i) => blobs.push(Object.assign(b, { key: id + i, ref: id, kind: 'tube', colour: t.hex, x: slot.x, y: slot.y, selected: state.selected.has(id) })));
    });
    const { R, slots } = pileSlots(state.piles.length, state.tubes, state.turned);
    state.piles.forEach((p, i) => {
      const slot = slots[i] || { x: 300, y: 200 };
      const b = pile(p.id, slot, R, p.colour, p.inputs);
      blobs.push(Object.assign(b, { key: p.id, ref: p.id, kind: 'pile', label: p.label, colour: p.colour, x: slot.x, y: slot.y, selected: state.selected.has(p.id) }));
    });
    return { blobs, R, missing: Math.max(0, state.piles.length - slots.length) };
  }

  function hit(scene, x, y) {
    for (let i = scene.blobs.length - 1; i >= 0; i--) {
      const b = scene.blobs[i];
      if (pointIn(b.outline, x, y)) return b;
    }
    // generous touch target: nearest blob centre within 22 units
    let best = null, bd = 22;
    scene.blobs.forEach(b => { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } });
    return best;
  }

  window.Scene = { build, hit, mixParts, mixHex, rgbParts, pileSlots, TUBE };
})();
