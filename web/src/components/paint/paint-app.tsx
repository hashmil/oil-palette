// Paint colours: one palette per painting guide, every guide colour mixed onto it.
// The route says where we are (painting and palette); everything else lives here.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  aiPrompt,
  extrasFor,
  guideOf,
  loadSaved,
  parseImport,
  pileList,
  placeKey,
  STORE,
  storeSaved,
  toJSON,
  tubesOnPalette,
  type CustomPile,
  type Layout,
  type Place,
  type Saved,
} from "@/lib/paint/model";
import { palKey } from "@/lib/paint/paintings";
import { mountRenderer, type Renderer } from "@/lib/paint/renderer";
import { build, hit, type MixPart, type Scene } from "@/lib/paint/scene";
import { PALETTE } from "@/lib/paint/tubes";

import { ConfirmDialog, type Confirm } from "./confirm-dialog";
import { ImportDialog } from "./import-dialog";
import { Slip } from "./slip";
import { Toolbar } from "./toolbar";
import { TubesSheet } from "./tubes-sheet";

const V = PALETTE.view;
const NONE: CustomPile[] = [];

type Fit = { w: number; h: number; top: number; turned: boolean };
/** A move in progress: the box keeps its old size and is transformed towards the new one. */
type Flip = { s: number; dy: number; turned: boolean };

// One motion style for the app (see styles.css): the iOS sheet curve, about 400 ms
const MOVE_MS = 400;
const FADE_MS = 280;
const reducedMotion = () =>
  typeof matchMedia !== "undefined" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;
const sameFit = (a: Fit | null, b: Fit) =>
  !!a && a.w === b.w && a.h === b.h && a.top === b.top && a.turned === b.turned;
/** What is chosen, for one place only: moving to another palette clears it. */
type Choice = { key: string; selected: string | null; draft: MixPart[] };

declare global {
  interface Window {
    __app?: unknown;
  }
}

export function PaintApp({
  place,
  go,
}: {
  place: Place;
  go: (p: Place) => void;
}) {
  const key = placeKey(place);
  const [saved] = useState(loadSaved);
  const [layout, setLayout] = useState<Layout>(
    saved.layout === "group" ? "group" : "number",
  );
  const [custom, setCustom] = useState<Saved["custom"]>(saved.custom ?? {});
  const [extras, setExtras] = useState<Saved["extras"]>(saved.extras ?? {});
  // The last palette chosen, kept while free mixing so it comes back after
  const [lastPalette, setLastPalette] = useState(saved.palette ?? "full");
  if (place.painting !== "free" && place.palette !== lastPalette)
    setLastPalette(place.palette);

  const [choice, setChoice] = useState<Choice>({
    key,
    selected: null,
    draft: [],
  });
  const selectedId = choice.key === key ? choice.selected : null;
  const draft = choice.key === key ? choice.draft : [];
  const choose = (selected: string | null, d: MixPart[] = []) =>
    setChoice({ key, selected, draft: d });

  const [menuOpen, setMenuOpen] = useState(false);
  const [tubesOpen, setTubesOpen] = useState(false);
  const [sheet, setSheet] = useState({
    open: false,
    title: "Import a palette",
    text: "",
    select: false,
  });
  const [toastMsg, setToastMsg] = useState<{
    text: string;
    show: boolean;
    n: number;
    undo?: () => void;
  }>({ text: "", show: false, n: 0 });
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // After Reset everything nothing is saved until he does something, as on a first visit
  const [fresh, setFresh] = useState(false);
  const [narrow, setNarrow] = useState(false);
  // Where the palette should be (target) and where the box and the paint are now (shown).
  // A change of target moves the box there with a transform; the paint is redrawn once at the end.
  const [target, setTarget] = useState<Fit | null>(null);
  const [shown, setShown] = useState<Fit | null>(null);
  const [flip, setFlip] = useState<Flip | null>(null);
  const fit = shown;
  // No WebGL, no paint: say so instead of a blank palette
  const [noGl] = useState(
    () =>
      typeof document !== "undefined" &&
      !document.createElement("canvas").getContext("webgl"),
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const slipRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLElement>(null);
  // Two WebGL canvases: a change of scene is drawn into the hidden one, which then fades in
  const renderers = useRef<Renderer[]>([]);
  const front = useRef(0);
  const fading = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawn = useRef<{ scene: Scene; w: number; h: number } | null>(null);
  const draws = useRef(0);
  const resizeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mine = custom[key] ?? NONE;
  const piles = useMemo(() => pileList(place, mine), [place, mine]);
  const tubes = useMemo(
    () => tubesOnPalette(place, extras, mine),
    [place, extras, mine],
  );
  const guide = guideOf(place);
  const selected = piles.find((p) => p.id === selectedId);
  const turned = shown?.turned;

  // The selection is drawn in the SVG overlay, not in the paint, so tapping never redraws WebGL
  const scene: Scene | null = useMemo(
    () =>
      turned === undefined
        ? null
        : build({
            tubes,
            piles,
            selected: new Set(),
            turned,
            layout: place.painting === "free" ? "number" : layout,
            groups: guide?.groups ?? [],
          }),
    [turned, tubes, piles, place.painting, layout, guide],
  );

  // The recipe sheet that just closed slides away as a copy, while the capsule comes back
  const isOpen = !!selected || draft.length > 0;
  const [lastOpen, setLastOpen] = useState<{
    selected: typeof selected;
    draft: MixPart[];
  } | null>(null);
  const [ghost, setGhost] = useState<typeof lastOpen>(null);
  if (isOpen) {
    if (lastOpen?.selected !== selected || lastOpen?.draft !== draft)
      setLastOpen({ selected, draft });
  } else if (lastOpen) {
    setLastOpen(null);
    if (!reducedMotion()) setGhost(lastOpen);
  }
  useEffect(() => {
    if (!ghost) return;
    const t = setTimeout(() => setGhost(null), MOVE_MS + 200);
    return () => clearTimeout(t);
  }, [ghost]);

  // ---------- keep what he has ----------
  useEffect(() => {
    if (fresh) {
      try {
        localStorage.removeItem(STORE);
      } catch {
        // nothing saved, nothing to clear
      }
      return;
    }
    storeSaved({
      painting: place.painting,
      palette: place.painting === "free" ? lastPalette : place.palette,
      layout,
      custom,
      extras,
    });
  }, [fresh, place, lastPalette, layout, custom, extras]);

  // ---------- layout ----------
  // The palette always gets the whole stage. Where it has room to spare (limited by width), it sits
  // where it will be once the recipe sheet opens, so tapping a pile does not move the paint.
  const measure = () => {
    const st = stageRef.current,
      slip = slipRef.current,
      probe = probeRef.current;
    if (!st || !slip || !probe) return;
    const cs = getComputedStyle(st);
    const extra = slip.classList.contains("open")
      ? 0
      : Math.max(0, probe.offsetHeight - slip.offsetHeight);
    const aw =
      st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ah = st.clientHeight - 8;
    const ratio = V.w / V.h;
    const turned = ah > aw * 1.05;
    const bw = turned ? ah : aw,
      bh = turned ? aw : ah;
    let w = bw,
      h = bw / ratio;
    if (h > bh) {
      h = bh;
      w = bh * ratio;
    }
    const next: Fit = {
      w: Math.floor(w),
      h: Math.floor(h),
      top: Math.max((turned ? w : h) / 2 + 4, (st.clientHeight - extra) / 2),
      turned,
    };
    setNarrow(innerWidth < 520);
    if (sameFit(target, next)) return;
    setTarget(next);
    if (!shown || reducedMotion()) {
      setShown(next);
      setFlip(null);
      return;
    }
    // FLIP: the box keeps its current size and moves and scales to the new one
    setFlip({
      s: next.w / shown.w,
      dy: next.top - shown.top,
      turned: next.turned,
    });
  };
  // The move ends: take the new size for real, and the paint is redrawn once
  const settle = () => {
    if (!target) return;
    setShown(target);
    setFlip(null);
  };
  useEffect(() => {
    if (!flip) return;
    const t = setTimeout(settle, MOVE_MS + 80);
    return () => clearTimeout(t);
  });
  // After every render: the slip may have opened or closed
  useLayoutEffect(measure);
  // Window resizes settle first, then the palette moves once
  useEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const ro = new ResizeObserver(() => {
      if (resizeTimer.current) clearTimeout(resizeTimer.current);
      resizeTimer.current = setTimeout(measure, 150);
    });
    ro.observe(st);
    return () => ro.disconnect();
  });

  // ---------- paint ----------
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    try {
      renderers.current = [mountRenderer(box), mountRenderer(box)];
    } catch (e) {
      console.error(e);
    }
    return () => {
      renderers.current.forEach((r) => r.destroy());
      renderers.current = [];
      drawn.current = null;
    };
  }, []);
  // Draw a new scene or size into the hidden canvas, then fade it in over the old one.
  // Never during a move: the box is transformed and the paint just scales with it.
  useLayoutEffect(() => {
    const rs = renderers.current;
    if (!scene || !shown || rs.length < 2) return;
    const d = drawn.current;
    if (d && d.scene === scene && d.w === shown.w && d.h === shown.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const back = 1 - front.current;
    try {
      rs[back].draw(scene, { w: shown.w, h: shown.h, dpr });
    } catch (e) {
      console.error(e);
      return;
    }
    const old = rs[front.current].canvas,
      next = rs[back].canvas;
    // First paint, a fade already running, or reduced motion: swap at once
    const quick = !d || fading.current !== null || reducedMotion();
    if (fading.current) clearTimeout(fading.current);
    fading.current = null;
    next.className = quick ? "front still" : "front";
    old.className = quick ? "" : "under";
    if (!quick)
      fading.current = setTimeout(() => {
        old.className = "";
        fading.current = null;
      }, FADE_MS + 40);
    front.current = back;
    drawn.current = { scene, w: shown.w, h: shown.h };
    draws.current++;
  }, [scene, shown]);

  // A debug handle for checks, as in the plain-JS app
  useEffect(() => {
    window.__app = {
      place,
      layout,
      selected: selectedId,
      draft,
      piles: () => piles,
      scene: () => scene,
      fit: () => fit,
      target: () => target,
      moving: () => !!flip,
      draws: () => draws.current,
      view: V,
    };
  });

  // ---------- tapping the palette ----------
  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scene || !fit) return;
    const r = e.currentTarget.getBoundingClientRect();
    const turned = fit.turned;
    const u = turned
      ? 1 - (e.clientY - r.top) / r.height
      : (e.clientX - r.left) / r.width;
    const v = turned
      ? (e.clientX - r.left) / r.width
      : (e.clientY - r.top) / r.height;
    const b = hit(scene, V.x + u * V.w, V.y + v * V.h);
    if (!b) choose(null);
    else if (b.kind === "pile") choose(b.ref);
    else {
      const i = draft.findIndex((d) => d.tube === b.ref);
      choose(
        null,
        i >= 0
          ? draft.filter((_, k) => k !== i)
          : [...draft, { tube: b.ref, parts: 1 }],
      );
    }
  };

  // ---------- mixing ----------
  const setMine = (next: CustomPile[]) => {
    setFresh(false);
    setCustom((c) => ({ ...c, [key]: next }));
  };
  const step = (parts: MixPart[], i: number, d: number, isDraft: boolean) => {
    const n = Math.max(0, parts[i].parts + d);
    if (n === 0 && (isDraft || parts.length > 1))
      return parts.filter((_, k) => k !== i);
    return parts.map((p, k) => (k === i ? { ...p, parts: n } : p));
  };
  const mix = () => {
    const id = "m" + Date.now().toString(36);
    setMine([
      ...mine,
      { id, name: "My mix", parts: draft.filter((p) => p.parts > 0) },
    ]);
    choose(id);
  };

  // ---------- toolbar actions ----------
  const moveTo = (p: Place) => {
    setFresh(false);
    setChoice({ key: placeKey(p), selected: null, draft: [] });
    go(p);
  };
  const toast = (text: string, undo?: () => void) =>
    setToastMsg((t) => ({ text, show: true, n: t.n + 1, undo }));
  useEffect(() => {
    if (!toastMsg.show) return;
    const t = setTimeout(
      () => setToastMsg((m) => ({ ...m, show: false })),
      toastMsg.undo ? 5000 : 1800,
    );
    return () => clearTimeout(t);
  }, [toastMsg.n, toastMsg.show, toastMsg.undo]);

  // ---------- clearing paint ----------
  const ask = (c: Confirm) => {
    setConfirm(c);
    setConfirmOpen(true);
  };
  const scrapeAll = () => {
    const gone = mine,
      k = key,
      n = gone.length;
    ask({
      title: "Scrape all off?",
      body: `This takes ${n === 1 ? "your mix" : n === 2 ? "both your mixes" : `all ${n} of your mixes`} off this palette. ${place.painting === "free" ? "The tubes stay." : "The guide's colours stay."}`,
      action: "Scrape off",
      run: () => {
        setMine([]);
        choose(null);
        toast(n === 1 ? "Scraped off 1 mix" : `Scraped off ${n} mixes`, () => {
          setCustom((c) => ({ ...c, [k]: gone }));
          setToastMsg((m) => ({ ...m, show: false }));
        });
      },
    });
  };
  const resetAll = () =>
    ask({
      title: "Reset everything?",
      body: "This clears every mix you made on every painting and palette, the tubes you added, and your layout and palette choices. The app starts as on your first visit. This cannot be undone.",
      action: "Reset",
      run: () => {
        // Clear what is saved straight away: moving from /free to a painting must not bring it back
        try {
          localStorage.removeItem(STORE);
        } catch {
          // nothing saved, nothing to clear
        }
        setCustom({});
        setExtras({});
        setLayout("number");
        setLastPalette("full");
        setChoice({ key: "tube-train/full", selected: null, draft: [] });
        setTubesOpen(false);
        setFresh(true);
        go({ painting: "tube-train", palette: "full" });
        toast("Everything reset");
      },
    });

  // The clipboard only works on https or localhost. Elsewhere, show the text so it can be copied by hand.
  const copyText = (text: string, done: string, title: string) => {
    const fallback = () => {
      setSheet({ open: true, title, text, select: true });
      toast("Select all and copy this text");
    };
    if (!navigator.clipboard || !window.isSecureContext) return fallback();
    navigator.clipboard.writeText(text).then(() => toast(done), fallback);
  };
  const json = () => toJSON(place, tubes, mine);
  const save = () => {
    const text = JSON.stringify(json(), null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    a.download = `palette-${place.painting === "free" ? "free" : place.painting + "-" + place.palette}.json`;
    a.click();
    copyText(text, "Saved the file and copied it", "Your palette as text");
  };
  const doImport = () => {
    try {
      const d = parseImport(sheet.text, Date.now().toString(36));
      const p = d.place;
      const k = placeKey(p);
      setFresh(false);
      setExtras((x) => ({ ...x, [k]: d.tubes }));
      setCustom((c) => ({ ...c, [k]: d.piles }));
      setSheet((s) => ({ ...s, open: false }));
      moveTo(p);
      toast("Palette imported");
    } catch {
      toast("That is not palette JSON");
    }
  };
  const toggleTube = (id: string) => {
    const cur = new Set(extrasFor(place, extras));
    if (cur.has(id)) cur.delete(id);
    else cur.add(id);
    setFresh(false);
    setExtras((x) => ({ ...x, [key]: [...cur] }));
  };

  // Escape closes whatever is on top (the menu and dialogs close themselves)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || menuOpen || sheet.open || confirmOpen) return;
      if (tubesOpen) setTubesOpen(false);
      else if (selectedId || draft.length) choose(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // ---------- overlay: selection rings, number tags, group captions ----------
  const overlay = scene ? (
    <svg
      // A new layout or palette remounts it, so tags and captions fade in with the new paint
      key={key + layout + String(scene.R) + turned}
      className="overlay"
      viewBox={`${V.x} ${V.y} ${V.w} ${V.h}`}
      aria-hidden="true"
    >
      {scene.blobs.map((b) => {
        const ring =
          b.ref === selectedId || draft.some((d) => d.tube === b.ref) ? (
            <path
              key={b.key + "-ring"}
              className="ring"
              d={`M${b.outline
                .map(
                  ([x, y]) =>
                    `${(b.x + (x - b.x) * 1.16).toFixed(1)} ${(b.y + (y - b.y) * 1.16).toFixed(1)}`,
                )
                .join(" L")}Z`}
              fill="none"
              stroke="#fff"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          ) : null;
        if (b.kind !== "pile") return ring;
        const r = Math.max(6.5, Math.min(9, scene.R * 0.32));
        const tx = b.x - scene.R * 1.08,
          ty = b.y - scene.R * 0.62;
        const fs = String(b.label).length > 1 ? r * 1.05 : r * 1.25;
        return [
          ring,
          <g
            key={b.key + "-tag"}
            transform={`translate(${tx.toFixed(1)} ${ty.toFixed(1)})${fit?.turned ? " rotate(90)" : ""}`}
          >
            <circle
              r={r}
              fill="#f5f3ef"
              stroke="rgba(0,0,0,.25)"
              strokeWidth=".8"
            />
            <text
              textAnchor="middle"
              dy={(fs * 0.36).toFixed(1)}
              fontSize={fs.toFixed(1)}
              fontWeight="700"
              fill="#1d1d1f"
            >
              {b.label}
            </text>
          </g>,
        ];
      })}
      {/* Group captions for the grouped layout: (x, y) is the start of the baseline */}
      {scene.labels.map((l, i) => {
        const t = (
          <text
            fontSize="11"
            fontWeight="600"
            fill="#000"
            stroke="rgba(255,255,255,.3)"
            strokeWidth="2"
            paintOrder="stroke"
            textAnchor="start"
            x={fit?.turned ? 0 : l.x.toFixed(1)}
            y={fit?.turned ? 0 : l.y.toFixed(1)}
          >
            {l.text}
          </text>
        );
        return fit?.turned ? (
          <g
            key={"l" + i}
            transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(90)`}
          >
            {t}
          </g>
        ) : (
          <g key={"l" + i}>{t}</g>
        );
      })}
    </svg>
  ) : null;

  return (
    <div className="app">
      <Toolbar
        place={place}
        narrow={narrow}
        layout={layout}
        menuOpen={menuOpen}
        onMenuOpen={setMenuOpen}
        onPainting={(id) =>
          moveTo({
            painting: id,
            palette: id === "free" ? "full" : palKey(id, lastPalette),
          })
        }
        onPalette={(k) =>
          moveTo({
            painting: place.painting,
            palette: palKey(place.painting, k),
          })
        }
        onLayout={(l) => {
          setFresh(false);
          setLayout(l);
        }}
        mixCount={mine.length}
        onScrapeAll={scrapeAll}
        onReset={resetAll}
        onTubes={() => setTubesOpen(true)}
        onSave={save}
        onImport={() =>
          setSheet({
            open: true,
            title: "Import a palette",
            text: "",
            select: false,
          })
        }
        onAi={() =>
          copyText(
            aiPrompt(place, json()),
            "Prompt copied. Paste it into your AI",
            "Prompt for your AI",
          )
        }
      />
      <div className="stage" ref={stageRef}>
        {/* The palette is a pointer surface, as in the plain-JS app: tap a pile or a tube. */}
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div
          className={"palette-box" + (flip ? " moving" : "")}
          ref={boxRef}
          onClick={tap}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget && e.propertyName === "transform")
              settle();
          }}
          style={
            shown
              ? {
                  width: shown.w + "px",
                  height: shown.h + "px",
                  top: shown.top + "px",
                  // Always the same list of functions, so the browser interpolates it smoothly
                  transform: `translate(-50%, -50%) translate(0px, ${flip ? flip.dy : 0}px) scale(${flip ? flip.s : 1}) rotate(${(flip ? flip.turned : shown.turned) ? -90 : 0}deg)`,
                }
              : { visibility: "hidden" }
          }
        >
          {noGl ? (
            <p className="nogl">
              This browser cannot draw the paint (WebGL is off).
            </p>
          ) : null}
          {overlay}
        </div>
      </div>
      <div className="dock">
        <i className="probe" ref={probeRef} aria-hidden="true" />
        <Slip
          ref={slipRef}
          place={place}
          selected={selected}
          draft={draft}
          onClose={() => choose(null)}
          onGoto={(n) => choose(key + "#" + n)}
          onDraftStep={(i, d) => choose(null, step(draft, i, d, true))}
          onMix={mix}
          onCustomStep={(id, i, d) =>
            setMine(
              mine.map((c) =>
                c.id === id ? { ...c, parts: step(c.parts, i, d, false) } : c,
              ),
            )
          }
          onScrape={(id) => {
            setMine(mine.filter((c) => c.id !== id));
            choose(null);
          }}
          mixCount={place.painting === "free" ? mine.length : 0}
          onScrapeAll={scrapeAll}
        />
        {ghost ? (
          <Slip
            key={"ghost-" + (ghost.selected?.id ?? "draft")}
            place={place}
            selected={ghost.selected}
            draft={ghost.draft}
            ghost
            onGhostDone={() => setGhost(null)}
            onClose={() => {}}
            onGoto={() => {}}
            onDraftStep={() => {}}
            onMix={() => {}}
            onCustomStep={() => {}}
            onScrape={() => {}}
          />
        ) : null}
      </div>

      <TubesSheet
        open={tubesOpen}
        onOpenChange={setTubesOpen}
        place={place}
        onPalette={new Set(tubes)}
        onToggle={toggleTube}
      />
      <ImportDialog
        open={sheet.open}
        title={sheet.title}
        text={sheet.text}
        selectText={sheet.select}
        onText={(text) => setSheet((s) => ({ ...s, text }))}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        onImport={doImport}
      />
      <ConfirmDialog
        open={confirmOpen}
        confirm={confirm}
        onClose={() => setConfirmOpen(false)}
      />
      <output
        className={
          "toast glass strong" +
          (toastMsg.show ? " show" : "") +
          (toastMsg.undo ? " has-action" : "")
        }
      >
        {toastMsg.text}
        {toastMsg.undo ? (
          <button
            type="button"
            className="toast-action"
            tabIndex={toastMsg.show ? 0 : -1}
            onClick={toastMsg.undo}
          >
            Undo
          </button>
        ) : null}
      </output>
    </div>
  );
}
