// Reads the colour recipes from the live painting guides and writes web/src/lib/paint/paintings.json.
// Run again whenever a guide's colours change:  node tools/extract-paintings.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
const { addLimitedPalettes } = require('./fit-palettes.cjs');

const GUIDES = [
  { id: 'tube-train', title: 'Wimbledon Park Tube', short: 'Tube train', url: 'https://pages.hashir.dev/tube-train' },
  { id: 'galle-lighthouse', title: 'Galle Lighthouse', short: 'Lighthouse', url: 'https://pages.hashir.dev/galle-lighthouse' }
];

const AMOUNTS = { '3 peas': 3, '2 peas': 2, '1½ peas': 1.5, '1 pea': 1, 'Half pea': 0.5, 'Rice grain': 0.1, 'Tiny dot': 0.03 };
const TUBE_IDS = {
  'Titanium White': 'titanium-white', 'Cad. Yellow Pale': 'cad-yellow-pale-hue', 'Yellow Ochre': 'yellow-ochre',
  'Cad. Red Deep': 'cad-red-deep-hue', 'Burnt Sienna': 'burnt-sienna', 'Burnt Umber': 'burnt-umber',
  'French Ultramarine': 'french-ultramarine', 'Phthalo Blue': 'phthalo-blue', 'Viridian Hue': 'viridian-hue',
  'Ivory Black': 'ivory-black', 'Ivory Black (opt.)': 'ivory-black'
};

function grab(src, name) {
  const i = src.indexOf(`const ${name} = [`);
  if (i < 0) throw new Error(name + ' not found');
  const j = src.indexOf('[', i);
  let d = 0;
  for (let k = j; k < src.length; k++) {
    if (src[k] === '[') d++;
    else if (src[k] === ']' && --d === 0) return vm.runInNewContext('(' + src.slice(j, k + 1) + ')');
  }
}

function convert(mix) {
  const n = parseInt(mix.name, 10);
  return {
    n, name: mix.name.replace(/^\d+\.\s*/, ''), step: mix.stepTag, result: mix.result, tip: mix.tip,
    group: (mix.groups || [])[0] || 'other',
    parts: mix.dabs.map(d => {
      const ref = /^Colour (\d+)/.exec(d.tube);
      const amount = AMOUNTS[d.amt];
      if (amount === undefined) throw new Error('Unknown amount ' + d.amt);
      if (ref) return { colour: +ref[1], amt: d.amt, v: amount };
      const tube = TUBE_IDS[d.tube];
      if (!tube) throw new Error('Unknown tube ' + d.tube);
      return { tube, amt: d.amt, v: amount, optional: /opt\./.test(d.tube) || undefined };
    })
  };
}

(async () => {
  const out = [];
  for (const g of GUIDES) {
    const html = await (await fetch(g.url)).text();
    const full = grab(html, 'MIXES').map(convert);
    // The guide's own colour filters, in page order, e.g. "Step 3: Sky"
    const unescape = t => t.replace(/&amp;/g, '&').trim();
    const groups = [...html.matchAll(/data-filter="([a-z0-9]+)">([^<]+)</g)].map(m => ({ id: m[1], label: unescape(m[2]) }))
      .filter((g, i, a) => g.id !== 'all' && a.findIndex(x => x.id === g.id) === i)
      .map(g => ({ ...g, short: g.label.replace(/^[^:]*:\s*/, '') }));
    // Colours outside the filters: the brown coat (Steps 1 and 2) goes first
    if (full.some(c => c.group === 'prep')) groups.unshift({ id: 'prep', label: 'Steps 1 & 2: Brown coat', short: 'Brown coat' });
    const zorn = grab(html, 'ZORN_MIXES').map(convert);
    // From the guide's Zorn notes: "Wherever a step says Burnt Sienna, use a rice grain each of Cad. Red Deep and Yellow Ochre"
    zorn.push({ n: 0, name: 'Burnt Sienna stand-in', step: 'Zorn notes · wherever a step says Burnt Sienna', result: null,
      tip: 'The 4-tube palette has no Burnt Sienna. A rice grain each of Red Deep and Yellow Ochre takes its place.', group: 'notes',
      parts: [{ tube: 'cad-red-deep-hue', amt: 'Rice grain', v: 0.1 }, { tube: 'yellow-ochre', amt: 'Rice grain', v: 0.1 }] });
    groups.push({ id: 'notes', label: 'Zorn notes', short: 'Zorn notes' });
    const painting = { ...g, groups, palettes: {
      full: { name: 'Full palette', short: 'Full', colours: full },
      zorn: { name: 'Zorn palette', short: 'Zorn (4 tubes)', about: 'White, Yellow Ochre, Cad. Red Deep and Ivory Black. Recipes from the guide.', colours: zorn } } };
    addLimitedPalettes(painting);
    out.push(painting);
    console.log(g.id, 'full', full.length, 'zorn', zorn.length, 'groups', groups.map(x => x.id + '=' + x.short).join(', '));
  }
  // JSON, so the app imports it and these tools read it. Generated: do not edit by hand.
  const file = path.join(__dirname, '..', 'web', 'src', 'lib', 'paint', 'paintings.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  console.log('wrote', file);
})().catch(e => { console.error(e); process.exit(1); });
