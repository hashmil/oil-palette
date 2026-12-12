// Fits the tinting strength of each tube so the app's mixing model reproduces the guides' own recipes
// (full and Zorn, both paintings) as closely as possible. White is fixed at 1.
// The guides' colours are estimates written by Claude, not measured paint, so this aligns the app with
// the guides; it does not make it physically exact. Prints the strengths; copy them into app/js/tubes.js.
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app', 'js');
const spectral = require(path.join(APP, 'spectral-3.0.0.min.js'));
const ctx = {}; vm.runInNewContext(fs.readFileSync(path.join(APP, 'tubes.js'), 'utf8').replace(/window\./g, 'this.'), ctx);
const w = {}; vm.runInNewContext(fs.readFileSync(path.join(APP, 'paintings.js'), 'utf8').replace(/window\./g, 'this.'), w);
const TUBE = Object.fromEntries(ctx.TUBES.map(t => [t.id, t]));

// Flatten recipes that use other colours into tube amounts
const recipes = [];
for (const P of w.PAINTINGS) for (const key of ['full', 'zorn']) {
  const cols = P.palettes[key].colours, byN = Object.fromEntries(cols.map(c => [c.n, c]));
  const flat = (c, scale) => c.parts.flatMap(p => p.tube ? [[p.tube, p.v * scale]] : (() => { const r = byN[p.colour]; const tot = r.parts.reduce((s, q) => s + q.v, 0); return flat(r, scale * p.v / tot); })());
  cols.filter(c => c.result).forEach(c => {
    const m = {}; flat(c, 1).forEach(([t, v]) => m[t] = (m[t] || 0) + v);
    const parts = Object.entries(m); if (parts.length > 1) recipes.push({ id: P.id + '/' + key + '/' + c.n, target: new spectral.Color(c.result).OKLab, parts });
  });
}

const colour = {};
function err(ts) {
  for (const id in ts) { colour[id] = new spectral.Color(TUBE[id].hex); colour[id].tintingStrength = ts[id]; }
  let e = 0;
  for (const r of recipes) {
    const m = spectral.mix(...r.parts.map(([id, v]) => [colour[id], Math.sqrt(v)])).OKLab;
    e += Math.hypot(m[0] - r.target[0], m[1] - r.target[1], m[2] - r.target[2]) * 100;
  }
  return e / recipes.length;
}

const ts = Object.fromEntries(ctx.TUBES.map(t => [t.id, t.id === "viridian-hue" ? 3 : t.ts]));
console.log('recipes', recipes.length, 'current error', err(ts).toFixed(2));
const grid = [0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
for (let pass = 0; pass < 5; pass++) for (const id in ts) {
  if (id === "titanium-white" || id === "viridian-hue") continue; // Viridian Hue is PG7, a strong stainer; the guides only use tiny dots of it, too little to fit
  let best = ts[id], be = err(ts);
  for (const v of grid) { ts[id] = v; const e = err(ts); if (e < be - 1e-9) { be = e; best = v; } }
  ts[id] = best;
}
console.log('fitted error', err(ts).toFixed(2));
console.log(JSON.stringify(ts, null, 1));
