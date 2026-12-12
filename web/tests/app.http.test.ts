import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import { APP_DIR, build, get, type Server, startServer } from "./server";

/**
 * The site is deployed as static files: dist/client, served by Cloudflare
 * with index.html for every path it has no file for (wrangler.toml at the
 * repo root). The first group checks those files; the second checks the
 * scaffold's Bun server (server.ts), still used by `just start`.
 */

const CLIENT = join(APP_DIR, "dist", "client");
let server: Server;
let shell: string;

beforeAll(async () => {
  await build();
  shell = await readFile(join(CLIENT, "index.html"), "utf8");
  server = await startServer();
});

afterAll(() => server?.stop());

describe("static build", () => {
  it("writes the page shell as index.html", () => {
    expect(shell).toContain("<title>Paint colours</title>");
    expect(shell).toContain('lang="en-GB"');
    expect(shell).toContain("viewport-fit=cover");
    expect(shell).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(shell).toContain('content="Colours"');
  });

  it("ships the manifest and every icon it names", async () => {
    const manifest = JSON.parse(
      await readFile(join(CLIENT, "manifest.webmanifest"), "utf8"),
    ) as { icons: { src: string }[] };
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons)
      await expect(readFile(join(CLIENT, icon.src))).resolves.toBeInstanceOf(
        Buffer,
      );
  });

  it("precaches the shell and every built asset for offline use", async () => {
    const sw = await readFile(join(CLIENT, "sw.js"), "utf8");
    const list = JSON.parse(
      /const PRECACHE = (\[.*\]);/.exec(sw)![1],
    ) as string[];
    expect(list).toContain("/");
    const assets = await readdir(join(CLIENT, "assets"));
    for (const a of assets) expect(list).toContain("/assets/" + a);
    for (const a of shell.matchAll(/\/assets\/[\w.-]+/g))
      expect(list).toContain(a[0]);
  });

  it("is what wrangler.toml deploys, with the SPA fallback", async () => {
    const toml = await readFile(join(APP_DIR, "..", "wrangler.toml"), "utf8");
    expect(toml).toContain('directory = "./web/dist/client"');
    expect(toml).toContain('not_found_handling = "single-page-application"');
  });
});

describe("Bun server", () => {
  it("answers a deep link with the page", async () => {
    const response = await get(server.url, "/tube-train/full");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(await response.text()).toContain("<title>Paint colours</title>");
  });

  it("lets browsers keep fingerprinted assets forever", async () => {
    const asset = /\/assets\/[\w.-]+\.(?:js|css)/.exec(shell)?.[0];
    if (!asset) throw new Error("the shell links no /assets/ file");
    const response = await get(server.url, asset);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it("never serves a file from outside dist/client", async () => {
    const response = await get(server.url, "/%2e%2e%2f%2e%2e%2fserver.ts");
    expect(response.status).not.toBe(200);
    expect(await response.text()).not.toContain("Bun.serve");
  });
});
