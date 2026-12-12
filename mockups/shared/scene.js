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

  // A knife-mixed pile: flatter, wider, one straight scraped edge, streaks of the parent colours
  function pile(id, slot, parts, colour) {
    const r = rng(id);
    const R = 36;
    const a = r() * Math.PI;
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
    // Streaks: partly mixed bands of each parent, following the knife
    const streaks = [];
    const live = parts.filter(p => p.parts > 0);
    live.forEach((p, j) => {
      const tint = mixParts([{ tube: p.tube, parts: 3 }, ...live.map(q => ({ tube: q.tube, parts: q.parts }))]);
      for (let k = 0; k < 2; k++) {
        const off = (r() - 0.5) * R * 1.2;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const u = -1.1 + 2.2 * i / 12;
          const q = rot(u * R * 1.2, off + Math.sin(u * 4 + j * 2 + k) * 3, a);
          pts.push([slot.x + q[0], slot.y + q[1]]);
        }
        streaks.push({ pts, colour: tint, width: 2 + r() * 3.5 });
      }
    });
    // Knife ridges: parallel, slightly wavy lines across the pile
    const ridges = [];
    for (let j = -7; j <= 7; j++) {
      if (r() < 0.3) continue;
      const s0 = -1.2 + r() * 0.6, s1 = 1.2 - r() * 0.6;
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const u = s0 + (s1 - s0) * i / 14;
        const q = rot(u * R * 1.25, j * 4.2 + (r() - 0.5) * 1.5 + Math.sin(u * 5 + j) * 1.1, a);
        pts.push([slot.x + q[0], slot.y + q[1]]);
      }
      ridges.push(pts);
    }
    return { outline, ridges, streaks, height: 0.7, flat: 1, angle: a };
  }

  function pointIn(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  // state: { tubes: [ids], piles: [{ id, name, parts:[{tube, parts}] }], selected: Set }
  function build(state) {
    const blobs = [];
    state.tubes.forEach(id => {
      const t = TUBE[id], slot = SLOTS[id];
      if (!t || !slot) return;
      const g = id === 'titanium-white' ? whiteHeap(id, slot) : dab(id, slot);
      const list = g.sub || [g];
      list.forEach((b, i) => blobs.push(Object.assign(b, { key: id + i, ref: id, kind: 'tube', colour: t.hex, x: slot.x, y: slot.y, selected: state.selected.has(id) })));
    });
    state.piles.forEach((p, i) => {
      const slot = PILE_SLOTS[i % PILE_SLOTS.length];
      const colour = mixParts(p.parts);
      const b = pile(p.id, slot, p.parts, colour);
      blobs.push(Object.assign(b, { key: p.id, ref: p.id, kind: 'pile', colour, x: slot.x, y: slot.y, selected: state.selected.has(p.id) }));
    });
    return { blobs };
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

  window.Scene = { build, hit, mixParts, rgbParts, TUBE };
})();
