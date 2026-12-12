import { createFileRoute, redirect } from "@tanstack/react-router";

// /tube-train opens its full palette.
export const Route = createFileRoute("/_app/$painting/")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/$painting/$palette",
      params: { painting: params.painting, palette: "full" },
      replace: true,
    });
  },
});
