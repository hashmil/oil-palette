import { createFileRoute, redirect } from "@tanstack/react-router";

import { loadSaved, placeFromHash, placePath } from "@/lib/paint/model";
import { isPainting, palKey } from "@/lib/paint/paintings";

// The home address opens a palette: an old hash link (/#tube-train/zorn) first,
// then the last palette he had open, then the first guide's full palette.
export const Route = createFileRoute("/_app/")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const fromHash = placeFromHash(window.location.hash);
    const saved = loadSaved();
    const place =
      fromHash ??
      (isPainting(saved.painting)
        ? {
            painting: saved.painting,
            palette: palKey(saved.painting, saved.palette),
          }
        : { painting: "tube-train", palette: "full" });
    throw redirect({ href: placePath(place), replace: true });
  },
});
