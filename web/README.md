# paint-colours (web)

The Paint colours app for colours.hashir.dev: TanStack Start on Bun (Vite+, Tailwind v4, shadcn on Base UI, React Compiler), built as a static site in SPA mode. The repo's own `README.md` explains the app; `AGENTS.md` and the `at3ch-app` skill explain the scaffold.

```sh
bun run dev         # http://localhost:3000
just check          # vp check: format, lint, typecheck
just test           # unit tests, then builds and checks the static output
just build          # static site into dist/client, plus the offline service worker
```

Deploy: `just build`, then `wrangler deploy` from the repo root. Cloudflare serves `dist/client` and answers every path without a file with `index.html`.

The scaffold's Bun server (`server.ts`, `just start`) and `Dockerfile` still work but the Cloudflare deploy does not use them.
