// Paint colours: one palette per painting guide, every guide colour mixed onto it.
(function () {
  const TUBE = Scene.TUBE;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAINTING = Object.fromEntries(PAINTINGS.map(p => [p.id, p]));
  const FREE = { id: 'free', title: 'Free mixing', short: 'Free mixing' };
  const STORE = 'oil-palette-v1';

  // ---------- state ----------
  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } })();
  const state = {
    painting: 'tube-train', palette: 'full',
    custom: saved.custom || {},   // key -> [{ id, name, parts: [{ tube, parts }] }]
    extras: saved.extras || {},   // key -> extra tube ids added by hand
    layout: saved.layout === 'group' ? 'group' : 'number',  // palette layout: number order or grouped by the guide's steps
    selected: new Set(), draft: []
  };
  // A palette key the painting really has (full, zorn, or any added later), else 'full'
  const palKey = (painting, k) => PAINTING[painting] && Object.prototype.hasOwnProperty.call(PAINTING[painting].palettes, k) ? k : 'full';
  const hashRoute = location.hash.slice(1).split('/');
  if (PAINTING[hashRoute[0]] || hashRoute[0] === 'free') { state.painting = hashRoute[0]; state.palette = palKey(hashRoute[0], hashRoute[1]); }
  else if (PAINTING[saved.painting] || saved.painting === 'free') { state.painting = saved.painting; state.palette = palKey(saved.painting, saved.palette); }

  const key = () => state.painting === 'free' ? 'free' : state.painting + '/' + state.palette;
  const guide = () => PAINTING[state.painting];
  const guideColours = () => guide() ? guide().palettes[state.palette].colours : [];
  // Palette names for the picker: "Full palette" -> "Full"; others also say how many tubes they use
  // Palette labels come from the guide data: short for the picker ("Zorn (4 tubes)"), name for sentences
  const pal = k => guide().palettes[k];
  const palShort = (k, narrow) => { const t = pal(k).short || pal(k).name; return narrow ? t.replace(/\s*\(.*\)$/, '') : t; };
  const customPiles = () => (state.custom[key()] = state.custom[key()] || []);
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify({ painting: state.painting, palette: state.palette, layout: state.layout, custom: state.custom, extras: state.extras })); } catch (e) {}
    try { history.replaceState(null, '', '#' + (state.painting === 'free' ? 'free' : key())); } catch (e) {}
  }

  // Tubes the guide's recipes need, in palette order
  function neededTubes() {
    if (state.painting === 'free') return [];
    const set = new Set(['titanium-white']);
    guideColours().forEach(c => c.parts.forEach(p => p.tube && set.add(p.tube)));
    return TUBES.map(t => t.id).filter(id => set.has(id));
  }
  function tubesOnPalette() {
    const extra = state.extras[key()] || (state.painting === 'free' ? TUBES.map(t => t.id) : []);
    const set = new Set([...neededTubes(), ...extra]);
    customPiles().forEach(p => p.parts.forEach(q => set.add(q.tube)));
    return TUBES.map(t => t.id).filter(id => set.has(id));
  }

  // Guide colours: the guide's own result colour (what he matches his knife against).
  // Mixes made in the app: worked out with spectral.js.
  function pileList() {
    const cols = guideColours();
    const byN = Object.fromEntries(cols.map(c => [c.n, c]));
    const hexOf = c => c.result || Scene.mixParts(c.parts.map(p => ({ tube: p.tube, parts: p.v })));
    const g = cols.map(c => ({
      id: key() + '#' + c.n, kind: 'guide', label: c.n || 'S', colour: hexOf(c), data: c, group: c.group,
      // streaks only for ingredients that make up a real share of the pile
      inputs: (() => { const tot = c.parts.reduce((s, p) => s + p.v, 0); return c.parts.filter(p => p.v / tot >= 0.12).map(p => p.tube ? TUBE[p.tube].hex : (byN[p.colour] ? hexOf(byN[p.colour]) : '#888888')); })()
    }));
    const m = customPiles().map((p, i) => ({
      id: p.id, kind: 'custom', label: 'M' + (i + 1), colour: Scene.mixParts(p.parts), data: p, group: 'mine',
      inputs: p.parts.filter(q => q.parts > 0).map(q => TUBE[q.tube].hex)
    }));
    return [...g, ...m];
  }

  // ---------- shell ----------
  // SF Symbol-like line icons, drawn by hand
  const ICON = (d, w = 22) => `<svg viewBox="0 0 22 22" width="${w}" height="${w}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const I = {
    tube: '<path d="M7 3h8v4l-1 2v9a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V9L7 7z"/><path d="M7 7h8"/>',
    save: '<path d="M11 3v11M6.5 9.5 11 14l4.5-4.5"/><path d="M4 15v2.5A1.5 1.5 0 0 0 5.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    load: '<path d="M11 14V3M6.5 7.5 11 3l4.5 4.5"/><path d="M4 15v2.5A1.5 1.5 0 0 0 5.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    copy: '<rect x="7" y="7" width="11" height="12" rx="2.5"/><path d="M15 7V5.5A2.5 2.5 0 0 0 12.5 3h-6A2.5 2.5 0 0 0 4 5.5v7A2.5 2.5 0 0 0 6.5 15H7"/>',
    close: '<path d="M6 6l10 10M16 6 6 16"/>',
    check: '<path d="M5 11.5l4 4L17 7"/>',
    more: '<circle cx="5" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="11" cy="11" r="1.3" fill="currentColor" stroke="none"/><circle cx="17" cy="11" r="1.3" fill="currentColor" stroke="none"/>',
    minus: '<path d="M6 11h10"/>', plus: '<path d="M6 11h10M11 6v10"/>',
    arrow: '<path d="M8.5 5.5 14 11l-5.5 5.5"/>',
    updown: '<path d="M7.5 8 11 4.5 14.5 8M7.5 14l3.5 3.5 3.5-3.5"/>'
  };
  document.body.insertAdjacentHTML('afterbegin', `
  <div class="app">
    <header class="bar">
      <div class="pick">
        <label class="pill glass">
          <select id="paintingSel" aria-label="Painting">
            ${PAINTINGS.map(p => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}
            <option value="free">Free mixing</option>
          </select>
          ${ICON(I.updown, 16)}
        </label>
      </div>
      <div class="pick pal" id="paletteWrap">
        <label class="pill glass">
          <select id="paletteSel" aria-label="Palette"></select>
          ${ICON(I.updown, 16)}
        </label>
      </div>
      <div class="acts">
        <button class="round glass" id="menuBtn" aria-label="More" aria-haspopup="true" aria-expanded="false">${ICON(I.more, 24)}</button>
        <div class="menu glass strong" id="menu" role="menu" hidden>
          <div id="layoutRow">
            <p class="menu-label" id="layoutLabel">Layout</p>
            <div class="seg" id="layoutSeg" role="group" aria-labelledby="layoutLabel">
              <span class="thumb"></span><button data-layout="number" aria-pressed="false">Numbered</button><button data-layout="group" aria-pressed="false">Grouped</button>
            </div>
            <hr>
          </div>
          <button role="menuitem" id="tubesBtn">${ICON(I.tube)}Tubes</button>
          <button role="menuitem" id="saveBtn">${ICON(I.save)}Save palette</button>
          <button role="menuitem" id="importBtn">${ICON(I.load)}Import palette</button>
          <button role="menuitem" id="aiBtn">${ICON(I.copy)}Copy prompt for AI</button>
        </div>
      </div>
    </header>
    <div class="stage" id="stage"><div class="palette-box" id="paletteBox"></div></div>
    <div class="dock"><i class="probe" id="slipProbe" aria-hidden="true"></i><div class="slip glass" id="slip" aria-live="polite"></div></div>

    <aside class="box glass strong" id="box" aria-label="Tubes">
      <div class="grabber"></div>
      <div class="sheet-head"><h2>Tubes</h2><button class="round ok trail" id="closeBox" aria-label="Done">${ICON(I.check)}</button></div>
      <div class="box-scroll" id="tubeList"></div>
    </aside>

    <div class="sheet" id="sheet">
      <div class="card glass strong" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
        <div class="sheet-head"><button class="round plain lead" id="cancelImport" aria-label="Cancel">${ICON(I.close)}</button><h2 id="sheetTitle">Import a palette</h2></div>
        <textarea id="importText" placeholder="Paste palette JSON here, or the answer your AI gave you"></textarea>
        <div class="row">
          <label class="btn">Choose file<input type="file" accept=".json,application/json" id="importFile" hidden></label>
          <button class="btn primary" id="doImport">Import</button>
        </div>
      </div>
    </div>
    <div class="toast glass strong" id="toast" role="status"></div>
  </div>`);

  const box = $('#paletteBox');
  const NS = 'http://www.w3.org/2000/svg';
  const overlay = document.createElementNS(NS, 'svg');
  overlay.setAttribute('class', 'overlay');
  const V = PALETTE.view;
  overlay.setAttribute('viewBox', `${V.x} ${V.y} ${V.w} ${V.h}`);
  try { Renderer.mount(box); } catch (e) { box.insertAdjacentHTML('afterbegin', '<p class="nogl">This browser cannot draw the paint (WebGL is off).</p>'); }
  box.appendChild(overlay);

  let scene = null, piles = [], turned = false;

  // ---------- layout ----------
  function fit() {
    const st = $('#stage');
    const cs = getComputedStyle(st);
    // The palette always gets the whole stage. Where it has room to spare (limited by width), it sits
    // where it will be once the recipe sheet opens, so tapping a pile does not move the paint.
    const slip = $('#slip'), extra = slip.classList.contains('open') ? 0 : Math.max(0, $('#slipProbe').offsetHeight - slip.offsetHeight);
    const aw = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = st.clientHeight - 8;
    const ratio = V.w / V.h;
    turned = ah > aw * 1.05;
    box.classList.toggle('turned', turned);
    const bw = turned ? ah : aw, bh = turned ? aw : ah;
    let w = bw, h = bw / ratio;
    if (h > bh) { h = bh; w = bh * ratio; }
    const nw = Math.floor(w) + 'px', nh = Math.floor(h) + 'px';
    box.style.top = Math.max((turned ? w : h) / 2 + 4, (st.clientHeight - extra) / 2) + 'px';
    if (box.style.width === nw && box.style.height === nh && scene) { drawOverlay(); return; }
    box.style.width = nw; box.style.height = nh;
    draw();
  }

  function draw() {
    piles = pileList();
    scene = Scene.build({ tubes: tubesOnPalette(), piles, selected: state.selected, turned,
      layout: state.painting === 'free' ? 'number' : state.layout, groups: (guide() && guide().groups) || [] });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    try { Renderer.draw(scene, { w: box.clientWidth, h: box.clientHeight, dpr }); } catch (e) { console.error(e); }
    drawOverlay(); drawTray(); drawSlip(); drawList(); persist();
    requestAnimationFrame(fit);
  }

  function drawOverlay() {
    let svg = '';
    scene.blobs.forEach(b => {
      if (b.selected || state.draft.some(d => d.tube === b.ref)) {
        const pad = 1.16;
        svg += `<path d="M${b.outline.map(([x, y]) => `${(b.x + (x - b.x) * pad).toFixed(1)} ${(b.y + (y - b.y) * pad).toFixed(1)}`).join(' L')}Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 3"/>`;
      }
      if (b.kind === 'pile') {
        const r = Math.max(6.5, Math.min(9, scene.R * 0.32));
        const tx = b.x - scene.R * 1.08, ty = b.y - scene.R * 0.62;
        const fs = String(b.label).length > 1 ? r * 1.05 : r * 1.25;
        svg += `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)})${turned ? ' rotate(90)' : ''}"><circle r="${r}" fill="#f5f3ef" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><text text-anchor="middle" dy="${(fs * 0.36).toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="700" fill="#1d1d1f">${b.label}</text></g>`;
      }
    });
    // Group captions for the grouped layout: (x, y) is the start of the baseline
    (scene.labels || []).forEach(l => {
      const t = `<text font-size="11" font-weight="600" fill="#000" stroke="rgba(255,255,255,.3)" stroke-width="2" paint-order="stroke" text-anchor="start"`;
      svg += turned
        ? `<g transform="translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(90)">${t} x="0" y="0">${esc(l.text)}</text></g>`
        : `${t} x="${l.x.toFixed(1)}" y="${l.y.toFixed(1)}">${esc(l.text)}</text>`;
    });
    overlay.innerHTML = svg;
  }

  function drawTray() {
    const narrow = innerWidth < 520;
    [...$('#paintingSel').options].forEach(o => { const p = PAINTING[o.value]; if (p) o.textContent = narrow ? p.short : p.title; });
    $('#paintingSel').value = state.painting;
    $('#paletteWrap').hidden = state.painting === 'free';
    if (guide()) {
      const keys = Object.keys(guide().palettes);
      $('#paletteSel').innerHTML = keys.map(k => `<option value="${esc(k)}">${esc(palShort(k, narrow))}</option>`).join('');
      $('#paletteSel').value = state.palette;
    }
    hug($('#paletteSel')); hug($('#paintingSel'));
    $('#layoutRow').hidden = state.painting === 'free';
    setSeg($('#layoutSeg'), 'layout', state.layout);
  }
  // Size a picker to its current text (same type as the select) so the capsule hugs it
  function hug(sel) {
    if (sel.closest('[hidden]')) return;
    const cs = getComputedStyle(sel);
    const m = document.createElement('span'); m.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily};letter-spacing:${cs.letterSpacing}`;
    m.textContent = sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : ''; document.body.appendChild(m);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    sel.style.width = '';
    const max = sel.id === 'paintingSel' ? sel.closest('.pick').clientWidth : 240;
    sel.style.width = Math.min(Math.ceil(m.getBoundingClientRect().width + pad + 2), max) + 'px';
    m.remove();
  }
  // Segmented control: mark the chosen button and slide the thumb under it
  function setSeg(seg, attr, value) {
    const bs = [...seg.querySelectorAll('button')];
    bs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === value)));
    seg.style.setProperty('--n', bs.length);
    seg.style.setProperty('--i', Math.max(0, bs.findIndex(b => b.dataset[attr] === value)));
  }

  // ---------- the slip under the palette ----------
  const TUBE_LABEL = id => TUBE[id].short;
  // Whole-number shares that add up to 100 (largest remainder), as the guides show them
  function shares(vals) {
    const tot = vals.reduce((a, b) => a + b, 0) || 1;
    const raw = vals.map(v => 100 * v / tot), out = raw.map(Math.floor);
    let left = 100 - out.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
    return out.map(p => p < 1 ? 'under 1%' : p + '%');
  }
  // A bar split by how much of each ingredient goes in
  function splitBar(items) {
    const tot = items.reduce((a, b) => a + b.v, 0) || 1;
    return `<div class="split" role="img" aria-label="${esc(items.map(i => i.name + ' ' + i.pct).join(', '))}">${items.map(i =>
      `<span style="flex-grow:${(i.v / tot).toFixed(4)};background:${i.hex}" title="${esc(i.name + ' ' + i.pct)}"></span>`).join('')}</div>`;
  }
  function guideItems(c, cols) {
    const pct = shares(c.parts.map(p => p.v));
    return c.parts.map((p, i) => {
      const ref = p.tube ? null : cols.find(x => x.n === p.colour);
      return { ...p, pct: pct[i], hex: p.tube ? TUBE[p.tube].hex : (ref ? ref.result : '#888'), name: p.tube ? TUBE_LABEL(p.tube) : 'Colour ' + p.colour };
    });
  }
  function partChip(p) {
    const pct = `<span class="pct">${p.pct}</span>`;
    if (p.tube) return `<span class="chip"><span class="dot" style="background:${p.hex}"></span>${esc(p.amt)} ${esc(p.name)}${p.optional ? ' (optional)' : ''}${pct}</span>`;
    return `<button class="chip ref" data-goto="${p.colour}" aria-label="${esc(p.amt + ' ' + p.name + ', ' + p.pct + '. Show its recipe')}"><span class="dot" style="background:${p.hex}"></span>${esc(p.amt)} ${esc(p.name)}${pct}${ICON(I.arrow, 14)}</button>`;
  }
  function stepperHtml(parts) {
    const pct = shares(parts.map(p => p.parts));
    return parts.map((p, i) => `<span class="chip mix"><span class="dot" style="background:${TUBE[p.tube].hex}"></span><span class="nm">${esc(TUBE_LABEL(p.tube))}</span>
      <button class="step" data-i="${i}" data-d="-1" aria-label="Less ${esc(TUBE_LABEL(p.tube))}">${ICON(I.minus, 16)}</button><b>${p.parts}</b><button class="step" data-i="${i}" data-d="1" aria-label="More ${esc(TUBE_LABEL(p.tube))}">${ICON(I.plus, 16)}</button><span class="pct">${pct[i]}</span></span>`).join('');
  }
  const customBar = parts => { const pct = shares(parts.map(p => p.parts)); return splitBar(parts.map((p, i) => ({ v: p.parts, hex: TUBE[p.tube].hex, name: TUBE_LABEL(p.tube), pct: pct[i] })).filter(i => i.v > 0)); };
  const ratio = parts => parts.filter(p => p.parts > 0).map(p => `${p.parts} ${p.parts === 1 ? 'part' : 'parts'} ${TUBE_LABEL(p.tube)}`).join(' : ');

  // The slip: a small capsule when nothing is chosen, an inset sheet once a colour is chosen
  function drawSlip() {
    const slip = $('#slip');
    const sel = piles.find(p => state.selected.has(p.id));
    const head = (colour, title, sub, action, aim) => `<div class="head${aim ? ' has-aim' : ''}"><div class="sw" style="background:${colour}"></div>${aim ? `<div class="aim" style="background:${aim}" role="img" aria-label="Aim: the full-palette colour" title="Aim: the full-palette colour"><span>aim</span></div>` : ''}
      <div class="titles"><div class="title">${title}</div><div class="sub">${sub}</div></div>${action || ''}
      <button class="round" id="closeSlip" aria-label="Close">${ICON(I.close, 16)}</button></div>`;
    const open = state.draft.length || sel;
    slip.className = 'slip glass ' + (open ? 'open strong' : 'peek');
    if (state.draft.length) {
      const parts = state.draft, mixed = Scene.mixParts(parts), rgb = Scene.rgbParts(parts);
      slip.innerHTML = head(mixed, 'New mix', parts.length === 1 ? 'Tap another tube to add it' : `${parts.length} tubes`,
        `<button class="btn primary" id="putBtn" ${parts.filter(p => p.parts > 0).length < 2 ? 'disabled' : ''}>Mix</button>`) +
        `<div class="body">${customBar(parts)}<div class="chips">${stepperHtml(parts)}</div>
        <p class="note">${esc(ratio(parts) || 'Add some parts')} · <span class="rgb" style="background:${rgb}"></span> plain RGB would give this</p></div>`;
      bindSteppers(parts, true);
      $('#putBtn').onclick = () => {
        const id = 'm' + Date.now().toString(36);
        customPiles().push({ id, name: 'My mix', parts: parts.filter(p => p.parts > 0) });
        state.draft = []; state.selected = new Set([id]); draw();
      };
    } else if (sel && sel.kind === 'guide') {
      const c = sel.data, cols = guideColours(), items = guideItems(c, cols);
      slip.innerHTML = head(sel.colour, `${c.n ? c.n + '. ' : ''}${esc(c.name)}`, esc(c.step), '', c.aim) +
        `<div class="body">${splitBar(items)}<div class="chips">${items.map(partChip).join('')}</div>
        ${c.tip ? `<p class="tip">${esc(c.tip)}</p>` : ''}</div>`;
      slip.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { state.selected = new Set([key() + '#' + b.dataset.goto]); draw(); });
    } else if (sel && sel.kind === 'custom') {
      const parts = sel.data.parts;
      slip.innerHTML = head(sel.colour, sel.label, 'Your mix', `<button class="btn danger" id="delBtn">Scrape off</button>`) +
        `<div class="body">${customBar(parts)}<div class="chips">${stepperHtml(parts)}</div><p class="note">${esc(ratio(parts))}</p></div>`;
      bindSteppers(parts, false);
      $('#delBtn').onclick = () => { state.custom[key()] = customPiles().filter(p => p.id !== sel.id); state.selected.clear(); draw(); };
    } else {
      const n = guideColours().length;
      slip.innerHTML = state.painting === 'free'
        ? '<strong>Free mixing</strong><span>Tap two or more tubes to mix a colour</span>'
        : `<strong>${n} colours, ${esc(pal(state.palette).name)}</strong><span>${esc(pal(state.palette).about || 'Tap a pile for its recipe, or tubes to mix')}</span>`;
    }
    if (open) $('#closeSlip').onclick = () => { state.selected.clear(); state.draft = []; draw(); };
  }
  function bindSteppers(parts, isDraft) {
    $('#slip').querySelectorAll('.step').forEach(b => b.onclick = () => {
      const i = +b.dataset.i, p = parts[i];
      p.parts = Math.max(0, p.parts + +b.dataset.d);
      if (p.parts === 0 && (isDraft || parts.length > 1)) parts.splice(i, 1);
      draw();
    });
  }

  // ---------- tube box ----------
  function drawList() {
    const need = neededTubes(), on = new Set(tubesOnPalette());
    const uses = id => guideColours().filter(c => c.parts.some(p => p.tube === id)).length;
    const row = (t, right) => `<li data-id="${t.id}"><span class="dot" style="background:${t.hex}"></span>
      <span><div class="nm">${esc(t.name)}</div><div class="pg">${t.pigments} · ${t.opacity}</div></span>${right}</li>`;
    const toggle = t => `<button class="btn small ${on.has(t.id) ? 'danger' : ''}" data-toggle="${t.id}">${on.has(t.id) ? 'Remove' : 'Add'}</button>`;
    let html = '';
    if (state.painting !== 'free') {
      const n = need.length;
      html += `<h3>For ${esc(guide().title)}</h3><p class="box-note">The ${n} tubes this painting's colours are mixed from. They stay on the palette.</p>
        <ul>${need.map(id => TUBES.find(t => t.id === id)).map(t => row(t, `<span class="uses">${uses(t.id) ? `In ${uses(t.id)} ${uses(t.id) === 1 ? 'colour' : 'colours'}` : 'Always out'}</span>`)).join('')}</ul>`;
      const others = TUBES.filter(t => !need.includes(t.id));
      if (others.length) html += `<h3>Other tubes</h3><p class="box-note">Not used in this painting. Add one to mix your own colours.</p><ul>${others.map(t => row(t, toggle(t))).join('')}</ul>`;
    } else {
      html += `<p class="box-note">Choose which tubes to squeeze out for free mixing.</p><ul>${TUBES.map(t => row(t, toggle(t))).join('')}</ul>`;
    }
    $('#tubeList').innerHTML = html;
    document.querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => {
      const id = b.dataset.toggle;
      const cur = new Set(state.extras[key()] || (state.painting === 'free' ? TUBES.map(t => t.id) : []));
      cur.has(id) ? cur.delete(id) : cur.add(id);
      state.extras[key()] = [...cur];
      draw();
    });
  }

  // ---------- tapping the palette ----------
  box.addEventListener('click', e => {
    const r = box.getBoundingClientRect();
    const u = turned ? 1 - (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    const v = turned ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const b = Scene.hit(scene, V.x + u * V.w, V.y + v * V.h);
    if (!b) { state.selected.clear(); state.draft = []; }
    else if (b.kind === 'pile') { state.draft = []; state.selected = new Set([b.ref]); }
    else {
      state.selected.clear();
      const i = state.draft.findIndex(d => d.tube === b.ref);
      if (i >= 0) state.draft.splice(i, 1); else state.draft.push({ tube: b.ref, parts: 1 });
    }
    draw();
  });

  // ---------- tray actions ----------
  $('#paintingSel').onchange = e => { state.painting = e.target.value; state.palette = palKey(state.painting, state.palette); state.selected.clear(); state.draft = []; draw(); };
  $('#paletteSel').onchange = e => { state.palette = palKey(state.painting, e.target.value); state.selected.clear(); state.draft = []; draw(); };
  document.querySelectorAll('#layoutSeg button').forEach(b => b.onclick = e => { e.stopPropagation(); state.layout = b.dataset.layout; draw(); });
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const closeMenu = () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.onclick = e => {
    e.stopPropagation(); menu.hidden = !menu.hidden; menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) menu.querySelector('[role=menuitem]').focus({ preventScroll: true });
  };
  menu.addEventListener('click', e => { if (e.target.closest('[role=menuitem]')) closeMenu(); });
  document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
  $('#tubesBtn').onclick = () => { $('#box').classList.add('open'); $('#closeBox').focus({ preventScroll: true }); };
  $('#closeBox').onclick = () => $('#box').classList.remove('open');
  // Escape closes whatever is on top
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!menu.hidden) { closeMenu(); menuBtn.focus(); }
    else if ($('#sheet').classList.contains('open')) $('#sheet').classList.remove('open');
    else if ($('#box').classList.contains('open')) $('#box').classList.remove('open');
    else if (state.selected.size || state.draft.length) { state.selected.clear(); state.draft = []; draw(); }
  });

  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); };
  // The clipboard only works on https or localhost. Elsewhere, show the text so it can be copied by hand.
  function copyText(text, done, title) {
    const fallback = () => { $('#sheetTitle').textContent = title; $('#importText').value = text; $('#sheet').classList.add('open'); $('#importText').select(); toast('Select all and copy this text'); };
    if (!navigator.clipboard || !window.isSecureContext) return fallback();
    navigator.clipboard.writeText(text).then(() => toast(done), fallback);
  }
  const toJSON = () => ({
    app: 'oil-palette', version: 2, painting: state.painting, palette: state.painting === 'free' ? undefined : state.palette,
    tubes: tubesOnPalette(),
    piles: customPiles().map(p => ({ name: p.name, parts: p.parts.map(q => ({ tube: q.tube, parts: q.parts })) }))
  });
  $('#saveBtn').onclick = () => {
    const text = JSON.stringify(toJSON(), null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = `palette-${state.painting === 'free' ? 'free' : state.painting + '-' + state.palette}.json`; a.click();
    copyText(text, 'Saved the file and copied it', 'Your palette as text');
  };
  $('#importBtn').onclick = () => { $('#sheetTitle').textContent = 'Import a palette'; $('#importText').value = ''; $('#sheet').classList.add('open'); };
  $('#cancelImport').onclick = () => $('#sheet').classList.remove('open');
  $('#importFile').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => $('#importText').value = t); };
  $('#doImport').onclick = () => {
    try {
      const raw = $('#importText').value;
      const d = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      if (PAINTING[d.painting] || d.painting === 'free') { state.painting = d.painting; state.palette = palKey(d.painting, d.palette); }
      else state.painting = 'free';
      state.extras[key()] = (d.tubes || []).filter(id => TUBE[id]);
      state.custom[key()] = (d.piles || []).map((p, i) => ({ id: 'm' + Date.now().toString(36) + i, name: p.name || 'Mix', parts: (p.parts || []).filter(q => TUBE[q.tube] && q.parts > 0).map(q => ({ tube: q.tube, parts: Math.round(q.parts) || 1 })) })).filter(p => p.parts.length);
      state.selected.clear(); state.draft = [];
      $('#sheet').classList.remove('open'); draw(); toast('Palette imported');
    } catch (err) { toast('That is not palette JSON'); }
  };
  $('#aiBtn').onclick = () => {
    const g = guide();
    const context = g ? `I am painting "${g.title}" (guide: ${g.url}) on the ${pal(state.palette).name}${pal(state.palette).about ? ` (${pal(state.palette).about.replace(/\.$/, '')})` : ''}. The guide already gives me these colours:\n${guideColours().filter(c => c.n).map(c => `- Colour ${c.n}: ${c.name}`).join('\n')}\n\n` : '';
    const prompt = `I paint in oils and plan my palette in a small web app. ${context}Please suggest extra mixes and answer with JSON only, in exactly this shape:

{
  "app": "oil-palette",
  "version": 2,
  "painting": "${state.painting}",${g ? `\n  "palette": "${state.palette}",` : ''}
  "tubes": ["tube ids to squeeze out, from the list below"],
  "piles": [
    { "name": "what the mix is for", "parts": [ { "tube": "tube id", "parts": 3 }, { "tube": "tube id", "parts": 1 } ] }
  ]
}

"parts" are whole-number ratios by volume, like 3 parts white to 1 part ochre. Use only these tube ids (Winsor & Newton Winton oils):
${TUBES.map(t => `- ${t.id}: ${t.name} (${t.pigments}, ${t.opacity.toLowerCase()})`).join('\n')}

Phthalo Blue and Viridian Hue are very strong, so use them in small parts. My current palette is:
${JSON.stringify(toJSON(), null, 2)}

What I want to mix: [describe it here]`;
    copyText(prompt, 'Prompt copied. Paste it into your AI', 'Prompt for your AI');
  };

  // Follow links like #galle-lighthouse/zorn while the page is open
  window.addEventListener('hashchange', () => {
    const [p, pal] = location.hash.slice(1).split('/');
    if (!(PAINTING[p] || p === 'free')) return;
    if (p === state.painting && palKey(p, pal) === state.palette) return;
    state.painting = p; state.palette = palKey(p, pal);
    state.selected.clear(); state.draft = []; draw();
  });

  new ResizeObserver(() => fit()).observe($('#stage'));
  drawSlip();
  fit();
  window.__app = { state, draw, piles: () => piles, scene: () => scene };
})();
