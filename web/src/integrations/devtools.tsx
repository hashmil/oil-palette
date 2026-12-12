// Developer tools, loaded only in development (see __root.tsx)
import { TanStackDevtools } from "@tanstack/react-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

import TanStackQueryDevtools from "@/integrations/tanstack-query/devtools";

export default function DevTools() {
  return (
    <TanStackDevtools
      config={{ position: "bottom-left" }}
      plugins={[
        { name: "Tanstack Router", render: <TanStackRouterDevtoolsPanel /> },
        TanStackQueryDevtools,
      ]}
    />
  );
}
