// Tubes: an inset sheet, from the bottom on phones and from the right on wider screens.
// Not modal: the palette stays live behind it, so adding a tube shows at once.
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  guideColours,
  guideOf,
  neededTubes,
  type Place,
} from "@/lib/paint/model";
import { TUBES, type Tube } from "@/lib/paint/tubes";

import { Icon } from "./icons";

export function TubesSheet({
  open,
  onOpenChange,
  place,
  onPalette,
  onToggle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  place: Place;
  onPalette: Set<string>;
  onToggle: (id: string) => void;
}) {
  const need = neededTubes(place);
  const cols = guideColours(place);
  const uses = (id: string) =>
    cols.filter((c) => c.parts.some((p) => p.tube === id)).length;
  const row = (t: Tube, right: React.ReactNode) => (
    <li key={t.id}>
      <span className="dot" style={{ background: t.hex }} />
      <span>
        <div className="nm">{t.name}</div>
        <div className="pg">
          {t.pigments} · {t.opacity}
        </div>
      </span>
      {right}
    </li>
  );
  const toggle = (t: Tube) => (
    <button
      type="button"
      className={"btn small " + (onPalette.has(t.id) ? "danger" : "")}
      onClick={() => onToggle(t.id)}
    >
      {onPalette.has(t.id) ? "Remove" : "Add"}
    </button>
  );
  const guide = guideOf(place);
  let list: React.ReactNode;
  if (guide) {
    const others = TUBES.filter((t) => !need.includes(t.id));
    list = (
      <>
        <h3>For {guide.title}</h3>
        <p className="box-note">
          The {need.length} tubes this painting's colours are mixed from. They
          stay on the palette.
        </p>
        <ul>
          {need
            .map((id) => TUBES.find((t) => t.id === id)!)
            .map((t) => {
              const n = uses(t.id);
              return row(
                t,
                <span className="uses">
                  {n
                    ? `In ${n} ${n === 1 ? "colour" : "colours"}`
                    : "Always out"}
                </span>,
              );
            })}
        </ul>
        {others.length ? (
          <>
            <h3>Other tubes</h3>
            <p className="box-note">
              Not used in this painting. Add one to mix your own colours.
            </p>
            <ul>{others.map((t) => row(t, toggle(t)))}</ul>
          </>
        ) : null}
      </>
    );
  } else {
    list = (
      <>
        <p className="box-note">
          Choose which tubes to squeeze out for free mixing.
        </p>
        <ul>{TUBES.map((t) => row(t, toggle(t)))}</ul>
      </>
    );
  }
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      modal={false}
      disablePointerDismissal
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="box glass strong"
        aria-label="Tubes"
      >
        <div className="grabber" />
        <div className="sheet-head">
          <SheetTitle>Tubes</SheetTitle>
          <button
            type="button"
            className="round ok trail"
            aria-label="Done"
            onClick={() => onOpenChange(false)}
          >
            <Icon name="check" />
          </button>
        </div>
        <div className="box-scroll">{list}</div>
      </SheetContent>
    </Sheet>
  );
}
