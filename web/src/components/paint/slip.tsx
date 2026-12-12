// The slip under the palette: a small capsule when nothing is chosen,
// an inset sheet of fixed height once a pile or tube is chosen.
import type { Ref } from "react";

import {
  guideColours,
  paletteOf,
  ratio,
  shares,
  type Pile,
  type Place,
} from "@/lib/paint/model";
import type { GuideColour, GuidePart } from "@/lib/paint/paintings";
import { mixParts, rgbParts, TUBE, type MixPart } from "@/lib/paint/scene";

import { Icon } from "./icons";

type Item = { v: number; hex: string; name: string; pct: string };

// A bar split by how much of each ingredient goes in
function SplitBar({ items }: { items: Item[] }) {
  const tot = items.reduce((a, b) => a + b.v, 0) || 1;
  return (
    <div
      className="split"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a drawn bar, not an image file
      role="img"
      aria-label={items.map((i) => i.name + " " + i.pct).join(", ")}
    >
      {items.map((i, k) => (
        <span
          key={k}
          style={{ flexGrow: (i.v / tot).toFixed(4), background: i.hex }}
          title={i.name + " " + i.pct}
        />
      ))}
    </div>
  );
}

type GuideItem = GuidePart & Item;
function guideItems(c: GuideColour, cols: GuideColour[]): GuideItem[] {
  const pct = shares(c.parts.map((p) => p.v));
  return c.parts.map((p, i) => {
    const ref = p.tube ? null : cols.find((x) => x.n === p.colour);
    return {
      ...p,
      pct: pct[i],
      hex: p.tube ? TUBE[p.tube].hex : (ref?.result ?? "#888"),
      name: p.tube ? TUBE[p.tube].short : "Colour " + p.colour,
    };
  });
}

function PartChip({
  p,
  onGoto,
}: {
  p: GuideItem;
  onGoto: (n: number) => void;
}) {
  const pct = <span className="pct">{p.pct}</span>;
  if (p.tube)
    return (
      <span className="chip">
        <span className="dot" style={{ background: p.hex }} />
        {p.amt} {p.name}
        {p.optional ? " (optional)" : ""}
        {pct}
      </span>
    );
  return (
    <button
      type="button"
      className="chip ref"
      onClick={() => onGoto(p.colour!)}
      aria-label={`${p.amt} ${p.name}, ${p.pct}. Show its recipe`}
    >
      <span className="dot" style={{ background: p.hex }} />
      {p.amt} {p.name}
      {pct}
      <Icon name="arrow" size={14} />
    </button>
  );
}

function Steppers({
  parts,
  onStep,
}: {
  parts: MixPart[];
  onStep: (i: number, d: number) => void;
}) {
  const pct = shares(parts.map((p) => p.parts));
  return (
    <>
      {parts.map((p, i) => {
        const name = TUBE[p.tube].short;
        return (
          <span className="chip mix" key={p.tube + i}>
            <span className="dot" style={{ background: TUBE[p.tube].hex }} />
            <span className="nm">{name}</span>
            <button
              type="button"
              className="step"
              onClick={() => onStep(i, -1)}
              aria-label={`Less ${name}`}
            >
              <Icon name="minus" size={16} />
            </button>
            <b>{p.parts}</b>
            <button
              type="button"
              className="step"
              onClick={() => onStep(i, 1)}
              aria-label={`More ${name}`}
            >
              <Icon name="plus" size={16} />
            </button>
            <span className="pct">{pct[i]}</span>
          </span>
        );
      })}
    </>
  );
}

function CustomBar({ parts }: { parts: MixPart[] }) {
  const pct = shares(parts.map((p) => p.parts));
  return (
    <SplitBar
      items={parts
        .map((p, i) => ({
          v: p.parts,
          hex: TUBE[p.tube].hex,
          name: TUBE[p.tube].short,
          pct: pct[i],
        }))
        .filter((i) => i.v > 0)}
    />
  );
}

function Head({
  colour,
  title,
  sub,
  action,
  aim,
  onClose,
}: {
  colour: string;
  title: string;
  sub: string;
  action?: React.ReactNode;
  aim?: string;
  onClose: () => void;
}) {
  return (
    <div className={"head" + (aim ? " has-aim" : "")}>
      <div className="sw" style={{ background: colour }} />
      {aim ? (
        <div
          className="aim"
          style={{ background: aim }}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a colour swatch, not an image file
          role="img"
          aria-label="Aim: the full-palette colour"
          title="Aim: the full-palette colour"
        >
          <span>aim</span>
        </div>
      ) : null}
      <div className="titles">
        <div className="title">{title}</div>
        <div className="sub">{sub}</div>
      </div>
      {action}
      <button
        type="button"
        className="round"
        onClick={onClose}
        aria-label="Close"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export function Slip({
  ref,
  place,
  selected,
  draft,
  onClose,
  onGoto,
  onDraftStep,
  onMix,
  onCustomStep,
  onScrape,
  mixCount = 0,
  onScrapeAll,
  ghost,
  onGhostDone,
}: {
  ref?: Ref<HTMLDivElement>;
  place: Place;
  selected: Pile | undefined;
  draft: MixPart[];
  onClose: () => void;
  onGoto: (n: number) => void;
  onDraftStep: (i: number, d: number) => void;
  onMix: () => void;
  onCustomStep: (id: string, i: number, d: number) => void;
  onScrape: (id: string) => void;
  /** Free mixing: how many mixes there are, and the quick way to scrape them all off */
  mixCount?: number;
  onScrapeAll?: () => void;
  /** A copy of the sheet that has just closed, sliding away */
  ghost?: boolean;
  onGhostDone?: () => void;
}) {
  const open = draft.length > 0 || !!selected;
  let body: React.ReactNode;
  if (draft.length) {
    const mixed = mixParts(draft),
      rgb = rgbParts(draft);
    body = (
      <>
        <Head
          colour={mixed}
          title="New mix"
          sub={
            draft.length === 1
              ? "Tap another tube to add it"
              : `${draft.length} tubes`
          }
          action={
            <button
              type="button"
              className="btn primary"
              disabled={draft.filter((p) => p.parts > 0).length < 2}
              onClick={onMix}
            >
              Mix
            </button>
          }
          onClose={onClose}
        />
        <div className="body">
          <CustomBar parts={draft} />
          <div className="chips">
            <Steppers parts={draft} onStep={onDraftStep} />
          </div>
          <p className="note">
            {ratio(draft) || "Add some parts"} ·{" "}
            <span className="rgb" style={{ background: rgb }} /> plain RGB would
            give this
          </p>
        </div>
      </>
    );
  } else if (selected && selected.kind === "guide") {
    const c = selected.data,
      items = guideItems(c, guideColours(place));
    body = (
      <>
        <Head
          colour={selected.colour}
          title={`${c.n ? c.n + ". " : ""}${c.name}`}
          sub={c.step}
          aim={c.aim}
          onClose={onClose}
        />
        <div className="body">
          <SplitBar items={items} />
          <div className="chips">
            {items.map((p, i) => (
              <PartChip key={i} p={p} onGoto={onGoto} />
            ))}
          </div>
          {c.tip ? <p className="tip">{c.tip}</p> : null}
        </div>
      </>
    );
  } else if (selected && selected.kind === "custom") {
    const parts = selected.data.parts;
    const id = selected.id;
    body = (
      <>
        <Head
          colour={selected.colour}
          title={String(selected.label)}
          sub="Your mix"
          action={
            <button
              type="button"
              className="btn danger"
              onClick={() => onScrape(id)}
            >
              Scrape off
            </button>
          }
          onClose={onClose}
        />
        <div className="body">
          <CustomBar parts={parts} />
          <div className="chips">
            <Steppers parts={parts} onStep={(i, d) => onCustomStep(id, i, d)} />
          </div>
          <p className="note">{ratio(parts)}</p>
        </div>
      </>
    );
  } else if (place.painting === "free") {
    body = (
      <>
        <strong>Free mixing</strong>
        <span>Tap two or more tubes to mix a colour</span>
        {mixCount && onScrapeAll ? (
          <button
            type="button"
            className="btn small danger scrape-all"
            onClick={onScrapeAll}
          >
            Scrape all off ({mixCount})
          </button>
        ) : null}
      </>
    );
  } else {
    const pal = paletteOf(place)!;
    body = (
      <>
        <strong>
          {pal.colours.length} colours, {pal.name}
        </strong>
        <span>{pal.about || "Tap a pile for its recipe, or tubes to mix"}</span>
      </>
    );
  }
  return (
    <div
      ref={ref}
      className={
        "slip glass " +
        (open ? "open strong" : "peek") +
        (ghost ? " ghost" : "")
      }
      aria-live={ghost ? undefined : "polite"}
      aria-hidden={ghost || undefined}
      inert={ghost || undefined}
      onAnimationEnd={(e) => {
        if (ghost && e.target === e.currentTarget) onGhostDone?.();
      }}
    >
      {body}
    </div>
  );
}
