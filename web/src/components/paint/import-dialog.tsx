// Import a palette (paste or file), and the text fallback when the clipboard is not allowed.
import { useEffect, useRef } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

import { Icon } from "./icons";

export function ImportDialog({
  open,
  title,
  text,
  selectText,
  onText,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  title: string;
  text: string;
  /** Select the text once shown, so it can be copied by hand. */
  selectText: boolean;
  onText: (t: string) => void;
  onOpenChange: (open: boolean) => void;
  onImport: () => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open && selectText) requestAnimationFrame(() => area.current?.select());
  }, [open, selectText]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="card glass strong" showCloseButton={false}>
        <div className="sheet-head">
          <button
            type="button"
            className="round plain lead"
            aria-label="Cancel"
            onClick={() => onOpenChange(false)}
          >
            <Icon name="close" />
          </button>
          <DialogTitle>{title}</DialogTitle>
        </div>
        <textarea
          ref={area}
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder="Paste palette JSON here, or the answer your AI gave you"
          aria-label="Palette JSON"
        />
        <div className="row">
          {/* A real button opens the hidden picker, so the keyboard can reach it */}
          <button
            type="button"
            className="btn"
            onClick={() => file.current?.click()}
          >
            Choose file
          </button>
          <input
            ref={file}
            type="file"
            accept=".json,application/json"
            hidden
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void f.text().then(onText);
              e.target.value = "";
            }}
          />
          <button type="button" className="btn primary" onClick={onImport}>
            Import
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
