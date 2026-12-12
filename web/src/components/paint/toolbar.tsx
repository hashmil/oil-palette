// Toolbar: no bar. Three floating glass groups: painting picker, palette picker, More menu.
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { guideOf, palShort, type Layout, type Place } from "@/lib/paint/model";
import { PAINTINGS } from "@/lib/paint/paintings";

import { Icon } from "./icons";

function Picker({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(v) => v !== null && onChange(v)}
    >
      <SelectTrigger className="pill glass" aria-label={label}>
        <SelectValue className="pill-text" />
        <Icon name="updown" size={16} />
      </SelectTrigger>
      <SelectContent
        className="picker glass strong"
        alignItemWithTrigger={false}
        align="start"
        sideOffset={8}
      >
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value} className="picker-item">
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Toolbar({
  place,
  narrow,
  layout,
  menuOpen,
  onMenuOpen,
  onPainting,
  onPalette,
  onLayout,
  onTubes,
  onSave,
  onImport,
  onAi,
  mixCount,
  onScrapeAll,
  onReset,
}: {
  place: Place;
  narrow: boolean;
  layout: Layout;
  menuOpen: boolean;
  onMenuOpen: (open: boolean) => void;
  onPainting: (id: string) => void;
  onPalette: (key: string) => void;
  onLayout: (l: Layout) => void;
  onTubes: () => void;
  onSave: () => void;
  onImport: () => void;
  onAi: () => void;
  mixCount: number;
  onScrapeAll: () => void;
  onReset: () => void;
}) {
  const guide = guideOf(place);
  const paintings = [
    ...PAINTINGS.map((p) => ({
      value: p.id,
      label: narrow ? p.short : p.title,
    })),
    { value: "free", label: "Free mixing" },
  ];
  return (
    <header className="bar">
      <div className="pick">
        <Picker
          label="Painting"
          value={place.painting}
          items={paintings}
          onChange={onPainting}
        />
      </div>
      {guide ? (
        <div className="pick pal">
          <Picker
            label="Palette"
            value={place.palette}
            items={Object.keys(guide.palettes).map((k) => ({
              value: k,
              label: palShort(guide, k, narrow),
            }))}
            onChange={onPalette}
          />
        </div>
      ) : null}
      <div className="acts">
        <DropdownMenu open={menuOpen} onOpenChange={onMenuOpen}>
          <DropdownMenuTrigger className="round glass" aria-label="More">
            <Icon name="more" size={24} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="menu glass strong"
            align="end"
            sideOffset={8}
          >
            {guide ? (
              <div>
                <p className="menu-label" id="layoutLabel">
                  Layout
                </p>
                <ToggleGroup
                  className="seg"
                  aria-labelledby="layoutLabel"
                  value={[layout]}
                  onValueChange={(v) =>
                    v[0] && onLayout(v[0] === "group" ? "group" : "number")
                  }
                  style={
                    {
                      "--n": 2,
                      "--i": layout === "group" ? 1 : 0,
                    } as React.CSSProperties
                  }
                >
                  <span className="thumb" />
                  <ToggleGroupItem value="number">Numbered</ToggleGroupItem>
                  <ToggleGroupItem value="group">Grouped</ToggleGroupItem>
                </ToggleGroup>
                <hr />
              </div>
            ) : null}
            <DropdownMenuItem onClick={onTubes}>
              <Icon name="tube" />
              Tubes
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onSave}>
              <Icon name="save" />
              Save palette
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onImport}>
              <Icon name="load" />
              Import palette
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onAi}>
              <Icon name="copy" />
              Copy prompt for AI
            </DropdownMenuItem>
            <hr />
            <DropdownMenuItem
              className="danger"
              disabled={!mixCount}
              onClick={onScrapeAll}
            >
              <Icon name="scrape" />
              Scrape all off
              {mixCount ? <span className="count">{mixCount}</span> : null}
            </DropdownMenuItem>
            <DropdownMenuItem className="danger" onClick={onReset}>
              <Icon name="reset" />
              Reset everything
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
