// Shared app shell for the three rendering mockups. Only the renderer differs.
(function () {
  const TUBE = Scene.TUBE;
  const $ = (s, el = document) => el.querySelector(s);

  const state = {
    name: 'My palette',
    tubes: PRESETS.all.tubes.slice(),
    piles: [{ id: 'pile-1', name: 'Sky green', parts: [{ tube: 'french-ultramarine', parts: 1 }, { tube: 'cad-yellow-pale-hue', parts: 2 }] }],
    selected: new Set(['pile-1']),
    draft: [] // tubes picked for a new mix
  };
  let scene = null, turned = false;

  document.body.insertAdjacentHTML('afterbegin', `
  <div class="app">
    <div class="tray">
      <div class="name">${state.name}<small>${window.ROUTE_LABEL}</small></div>
      <button class="btn" id="tubesBtn">Tubes</button>
      <button class="btn" id="saveBtn">Save</button>
      <button class="btn" id="importBtn">Import</button>
      <button class="btn primary" id="aiBtn">Paste to AI</button>
    </div>
    <div class="stage" id="stage">
      <div class="palette-box" id="paletteBox"></div>
    </div>
    <div class="slip" id="slip"></div>

    <aside class="box" id="box" aria-label="Your tubes">
      <header><h2>Your tubes</h2><button class="btn" id="closeBox">Done</button></header>
      <div class="presets">
        <button class="btn" data-preset="weekend">Weekend 8</button>
        <button class="btn" data-preset="all">All 10</button>
        <button class="btn" data-preset="zorn">Zorn 4</button>
      </div>
      <ul id="tubeList"></ul>
    </aside>

    <div class="sheet" id="sheet">
      <div class="card">
        <h2>Import a palette</h2>
        <textarea id="importText" placeholder="Paste palette JSON here, or the answer your AI gave you"></textarea>
        <div class="row">
          <label class="btn">Choose file<input type="file" accept=".json,application/json" id="importFile" hidden></label>
          <button class="btn" id="cancelImport">Cancel</button>
          <button class="btn primary" id="doImport">Import</button>
        </div>
      </div>
    </div>
    <div class="toast" id="toast"></div>
  </div>`);

  const box = $('#paletteBox');
  const overlayNS = 'http://www.w3.org/2000/svg';
  const overlay = document.createElementNS(overlayNS, 'svg');
  overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  const V = PALETTE.view;
  overlay.setAttribute('viewBox', `${V.x} ${V.y} ${V.w} ${V.h}`);

  Renderer.mount(box);
  box.appendChild(overlay);

  // Fit the palette into the stage, keeping its shape
  function fit() {
    const st = $('#stage');
    const cs = getComputedStyle(st);
    const aw = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = st.clientHeight - 8;
    const ratio = V.w / V.h;
    // On a portrait screen the palette stands on its side (?turn=0 keeps it flat)
    const want = new URLSearchParams(location.search).get('turn') !== '0';
    turned = want && ah > aw;
    box.classList.toggle('turned', turned);
    const bw = turned ? ah : aw, bh = turned ? aw : ah;
    let w = bw, h = bw / ratio;
    if (h > bh) { h = bh; w = bh * ratio; }
    box.style.width = Math.floor(w) + 'px';
    const nw = Math.floor(w) + 'px', nh = Math.floor(h) + 'px';
    if (box.style.width === nw && box.style.height === nh && scene) return;
    box.style.width = nw; box.style.height = nh;
    draw();
  }

  function draw() {
    scene = Scene.build(state);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    Renderer.draw(scene, { w: box.clientWidth, h: box.clientHeight, dpr });
    drawOverlay();
    drawSlip();
    drawList();
  }

  function drawOverlay() {
    overlay.innerHTML = '';
    scene.blobs.filter(b => b.selected || state.draft.some(d => d.tube === b.ref)).forEach(b => {
      const p = document.createElementNS(overlayNS, 'path');
      const pad = 1.18, cx = b.x, cy = b.y;
      p.setAttribute('d', 'M' + b.outline.map(([x, y]) => `${(cx + (x - cx) * pad).toFixed(1)} ${(cy + (y - cy) * pad).toFixed(1)}`).join(' L') + 'Z');
      p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#fff'); p.setAttribute('stroke-width', '1.6'); p.setAttribute('stroke-dasharray', '4 3');
      overlay.appendChild(p);
    });
  }

  const partLabel = (n, t) => `${n} ${n === 1 ? 'part' : 'parts'} ${TUBE[t].short}`;
  const recipe = parts => parts.filter(p => p.parts > 0).map(p => partLabel(p.parts, p.tube)).join(' : ');

  function partsHtml(parts) {
    return parts.map((p, i) => `<span class="part"><span class="dot" style="background:${TUBE[p.tube].hex}"></span>${TUBE[p.tube].short}
      <button class="step" data-i="${i}" data-d="-1" aria-label="Less">&minus;</button><b>${p.parts}</b><button class="step" data-i="${i}" data-d="1" aria-label="More">+</button></span>`).join('');
  }

  function drawSlip() {
    const slip = $('#slip');
    const pile = state.piles.find(p => state.selected.has(p.id));
    let parts = null, mode = '';
    if (state.draft.length) { parts = state.draft; mode = 'draft'; }
    else if (pile) { parts = pile.parts; mode = 'pile'; }
    if (!parts) {
      slip.innerHTML = `<p class="hint">Tap two or more tube dabs to start a mix. Tap a mixed pile to change its parts.</p>`;
      return;
    }
    const mixed = Scene.mixParts(parts), rgb = Scene.rgbParts(parts);
    slip.innerHTML = `
      <div><div class="parts">${partsHtml(parts)}</div><div class="recipe" style="margin-top:6px">${recipe(parts) || 'Add some parts'}</div></div>
      <div class="result">
        <span class="sw" style="background:${mixed}" title="Paint mix ${mixed}"></span>
        <div class="txt"><strong>${mode === 'pile' ? pile.name : 'New mix'}</strong>
          <span style="display:inline-flex;align-items:center;gap:5px"><span class="rgb" style="background:${rgb}"></span>plain RGB would give this</span></div>
        ${mode === 'draft' ? `<button class="btn primary" id="putBtn" ${parts.filter(p => p.parts > 0).length < 2 ? 'disabled' : ''}>Mix</button>` : ''}
      </div>`;
    slip.querySelectorAll('.step').forEach(b => b.onclick = () => {
      const p = parts[+b.dataset.i];
      p.parts = Math.max(0, p.parts + +b.dataset.d);
      if (mode === 'draft' && p.parts === 0) state.draft.splice(+b.dataset.i, 1);
      draw();
    });
    const put = $('#putBtn');
    if (put) put.onclick = () => {
      const id = 'pile-' + Date.now();
      state.piles.push({ id, name: 'Mix ' + (state.piles.length + 1), parts: state.draft.filter(p => p.parts > 0) });
      state.draft = []; state.selected = new Set([id]);
      draw();
    };
  }

  function drawList() {
    $('#tubeList').innerHTML = TUBES.map(t => `<li data-id="${t.id}" class="${state.tubes.includes(t.id) ? 'is-on' : ''}">
      <span class="dot" style="background:${t.hex}"></span>
      <span><div class="nm">${t.name}</div><div class="pg">${t.pigments} · ${t.opacity}</div></span>
      <span class="on">${state.tubes.includes(t.id) ? 'On palette' : 'Add'}</span></li>`).join('');
    document.querySelectorAll('#tubeList li').forEach(li => li.onclick = () => {
      const id = li.dataset.id;
      state.tubes = state.tubes.includes(id) ? state.tubes.filter(x => x !== id) : state.tubes.concat(id);
      draw();
    });
  }

  // Tapping the palette
  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    const u = turned ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    const v = turned ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const x = V.x + u * V.w, y = V.y + v * V.h;
    const b = Scene.hit(scene, x, y);
    if (!b) { state.selected.clear(); state.draft = []; draw(); return; }
    if (b.kind === 'pile') { state.draft = []; state.selected = new Set([b.ref]); }
    else {
      state.selected.clear();
      const i = state.draft.findIndex(d => d.tube === b.ref);
      if (i >= 0) state.draft.splice(i, 1); else state.draft.push({ tube: b.ref, parts: 1 });
    }
    draw();
  });

  // Tube box
  $('#tubesBtn').onclick = () => $('#box').classList.toggle('open');
  $('#closeBox').onclick = () => $('#box').classList.remove('open');
  document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { state.tubes = PRESETS[b.dataset.preset].tubes.slice(); draw(); });

  // Save, import, AI prompt
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1600); };
  const toJSON = () => ({
    app: 'oil-palette', version: 1, name: state.name,
    tubes: state.tubes,
    piles: state.piles.map(p => ({ name: p.name, parts: p.parts.map(q => ({ tube: q.tube, parts: q.parts })) }))
  });
  // The clipboard only works on https or localhost. Elsewhere, show the text so it can be copied by hand.
  function copyText(text, done) {
    const fallback = () => { $('#importText').value = text; $('#sheet').classList.add('open'); $('#importText').select(); toast('Select all and copy this text'); };
    if (!navigator.clipboard || !window.isSecureContext) return fallback();
    navigator.clipboard.writeText(text).then(() => toast(done), fallback);
  }
  $('#saveBtn').onclick = () => {
    const text = JSON.stringify(toJSON(), null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = 'palette.json'; a.click();
    copyText(text, 'Saved palette.json and copied it');
  };
  $('#importBtn').onclick = () => $('#sheet').classList.add('open');
  $('#cancelImport').onclick = () => $('#sheet').classList.remove('open');
  $('#importFile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => $('#importText').value = t); };
  $('#doImport').onclick = () => {
    try {
      const raw = $('#importText').value;
      const d = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      state.tubes = (d.tubes || []).filter(id => TUBE[id]);
      state.piles = (d.piles || []).map((p, i) => ({ id: 'pile-i' + i, name: p.name || 'Mix ' + (i + 1), parts: (p.parts || []).filter(q => TUBE[q.tube]) }));
      state.name = d.name || state.name; state.selected.clear(); state.draft = [];
      $('#sheet').classList.remove('open'); draw(); toast('Palette imported');
    } catch (err) { toast('That is not palette JSON'); }
  };
  $('#aiBtn').onclick = () => {
    const prompt = `I paint in oils and plan my palette in a small web app. Please plan a palette for me and answer with JSON only, in exactly this shape:

{
  "app": "oil-palette",
  "version": 1,
  "name": "short name for the palette",
  "tubes": ["tube ids to squeeze out, from the list below"],
  "piles": [
    { "name": "what the mix is for", "parts": [ { "tube": "tube id", "parts": 3 }, { "tube": "tube id", "parts": 1 } ] }
  ]
}

"parts" are whole-number ratios by volume, like 3 parts white to 1 part ochre. Use only these tube ids (Winsor & Newton Winton oils):
${TUBES.map(t => `- ${t.id}: ${t.name} (${t.pigments}, ${t.opacity.toLowerCase()})`).join('\n')}

Phthalo Blue and Viridian Hue are very strong, so use them in small parts. My current palette is:
${JSON.stringify(toJSON(), null, 2)}

What I want to paint: [describe it here]`;
    copyText(prompt, 'Prompt copied. Paste it into your AI');
  };

  // The stage shrinks and grows with the mixing slip, so size the palette from the stage itself
  new ResizeObserver(() => fit()).observe($('#stage'));
  drawSlip();
  fit();
  window.__app = { state, draw, fit };
})();
