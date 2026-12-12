// Works out recipes for limited palettes the guides do not cover.
// For each guide colour it searches whole guide amounts (tiny dot to 3 peas) of the palette's tubes
// and keeps the mix whose colour, by the app's own mixing model (spectral.js plus tube strengths),
// comes closest to the guide's full-palette colour.
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'app', 'js');
const spectral = require(path.join(APP, 'spectral-3.0.0.min.js'));
const sandbox = { window: {} }; sandbox.TUBES = undefined;
vm.runInNewContext(fs.readFileSync(path.join(APP, 'tubes.js'), 'utf8').replace(/window\./g, 'this.'), sandbox);
const TUBE = Object.fromEntries(sandbox.TUBES.map(t => [t.id, t]));

// Palettes worth trying with the Winton basic set. Sources and reasons are in RESEARCH.md.
const LIMITED = [
  { key: 'apelles', name: 'Apelles palette', short: 'Apelles (4 tubes)', tubes: ['titanium-white', 'yellow-ochre', 'burnt-sienna', 'ivory-black'],
    about: 'The ancient Greek four-colour palette: white, yellow earth, red earth and black. No blue, so blues turn into cool greys.' },
  { key: 'earth', name: 'Earth palette', short: 'Earth (5 tubes)', tubes: ['titanium-white', 'yellow-ochre', 'burnt-sienna', 'burnt-umber', 'ivory-black'],
    about: 'Rembrandt-style earth colours: warm, deep shadows. No blue, so skies become warm greys.' },
  { key: 'triad', name: 'Primary triad', short: 'Primary triad (4 tubes)', tubes: ['titanium-white', 'cad-yellow-pale-hue', 'cad-red-deep-hue', 'french-ultramarine'],
    about: 'One yellow, one red, one blue and white: brighter than Zorn and covers greens and violets.' }
];

const STEPS = [['Tiny dot', 0.03], ['Rice grain', 0.1], ['Half pea', 0.5], ['1 pea', 1], ['1½ peas', 1.5], ['2 peas', 2], ['3 peas', 3]];
const colourOf = {};
const col = id => colourOf[id] || (colourOf[id] = (() => { const c = new spectral.Color(TUBE[id].hex); c.tintingStrength = TUBE[id].ts; return c; })());
const lab = h => new spectral.Color(h).OKLab;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 100;
function mixOf(parts) { // same as the app: square root of the parts, per-tube strength
  if (parts.length === 1) return TUBE[parts[0][0]].hex;
  return spectral.mix(...parts.map(([id, v]) => [col(id), Math.sqrt(v)])).toString().toLowerCase();
}

function fit(target, tubes) {
  const T = lab(target);
  let best = { d: 1e9 };
  // every way of choosing an amount (or none) of each tube, at most 4 tubes, at least 1 pea of something
  const n = tubes.length, opts = [0, ...STEPS.map(s => s[1])];
  const idx = new Array(n).fill(0);
  const total = opts.length ** n;
  for (let k = 0; k < total; k++) {
    let r = k; for (let i = 0; i < n; i++) { idx[i] = r % opts.length; r = Math.floor(r / opts.length); }
    const parts = []; let big = 0;
    for (let i = 0; i < n; i++) if (idx[i]) { parts.push([tubes[i], opts[idx[i]]]); big = Math.max(big, opts[idx[i]]); }
    if (!parts.length || parts.length > 4 || big < 1) continue;
    const hex = mixOf(parts);
    const d = dist(lab(hex), T) + 0.15 * parts.length; // tiny nudge towards fewer tubes
    if (d < best.d) best = { d, parts, hex };
  }
  return best;
}

const closeness = d => d < 3 ? 'Close match' : d < 6 ? 'Near match' : d < 10 ? 'Rough match' : 'Out of reach for this palette; nearest it can do';

function addLimitedPalettes(painting) {
  const full = painting.palettes.full.colours;
  for (const L of LIMITED) {
    const colours = full.map(c => {
      const f = fit(c.result, L.tubes);
      const d = f.d - 0.15 * f.parts.length;
      const amt = v => STEPS.find(s => s[1] === v)[0];
      // biggest amount first, as the guides list them
      const parts = f.parts.sort((a, b) => b[1] - a[1]).map(([tube, v]) => ({ tube, amt: amt(v), v }));
      return { n: c.n, name: c.name, step: c.step, group: c.group, result: f.hex, aim: c.result, fit: +d.toFixed(1),
        tip: `${closeness(d)} to the full-palette colour (the small swatch). Worked out by the app, not from the guide, so test a dab before you rely on it. Use it where the guide uses Colour ${c.n}.`, parts };
    });
    painting.palettes[L.key] = { name: L.name, short: L.short, about: L.about, worked: true, colours };
    console.log(painting.id, L.key, colours.map(c => c.n + ':' + c.fit).join(' '));
  }
}

module.exports = { addLimitedPalettes, LIMITED };
