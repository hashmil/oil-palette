import {
  ClientOnly,
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { PaintApp } from "@/components/paint/paint-app";
import { placeFromHash, type Place } from "@/lib/paint/model";

// One layout for every palette, so the WebGL palette stays mounted while he
// switches paintings and palettes. The child routes only check the address.
export const Route = createFileRoute("/_app")({ component: AppLayout });

function AppLayout() {
  const params = useParams({ strict: false });
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const free = pathname === "/free";
  const painting = free ? "free" : params.painting;
  const palette = free ? "full" : params.palette;
  const routed = useMemo<Place | null>(
    () => (painting && palette ? { painting, palette } : null),
    [painting, palette],
  );
  // Keep the last palette while the address changes (for example /free to a painting),
  // so the app stays mounted: no flash, and no state lost half way through an action
  const [last, setLast] = useState<Place | null>(routed);
  if (routed && routed !== last) setLast(routed);
  const place = routed ?? last;

  const go = (p: Place) =>
    p.painting === "free"
      ? void navigate({ to: "/free", replace: true })
      : void navigate({
          to: "/$painting/$palette",
          params: { painting: p.painting, palette: p.palette },
          replace: true,
        });

  // Old links like /#galle-lighthouse/zorn, followed while the page is open
  useEffect(() => {
    const onHash = () => {
      const p = placeFromHash(location.hash);
      if (p) go(p);
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  });

  // The page shell is prerendered once, for every address, with no palette in it.
  // The palette is drawn after hydration, so the shell and the first client render agree.
  return (
    <>
      <ClientOnly>
        {place ? <PaintApp place={place} go={go} /> : null}
      </ClientOnly>
      <Outlet />
    </>
  );
}
