import { createFileRoute, redirect } from "@tanstack/react-router";

import { PAINTING, palKey } from "@/lib/paint/paintings";

// A painting guide and one of its palettes, e.g. /galle-lighthouse/zorn.
// The palette itself is drawn by the _app layout.
export const Route = createFileRoute("/_app/$painting/$palette")({
  beforeLoad: ({ params }) => {
    if (!Object.hasOwn(PAINTING, params.painting))
      throw redirect({ to: "/", replace: true });
    const palette = palKey(params.painting, params.palette);
    if (palette !== params.palette)
      throw redirect({
        to: "/$painting/$palette",
        params: { painting: params.painting, palette },
        replace: true,
      });
  },
});
