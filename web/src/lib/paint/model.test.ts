import { describe, expect, it } from "vite-plus/test";

import { parseImport, placeFromHash, shares } from "./model";
import { PAINTINGS } from "./paintings";
import { mixParts } from "./scene";

describe("shares", () => {
  it("adds up to 100 and marks tiny amounts", () => {
    expect(shares([3, 0.1, 0.1, 0.03])).toEqual(["93%", "3%", "3%", "1%"]);
    expect(shares([300, 1])).toEqual(["100%", "under 1%"]);
  });
});

describe("old hash links", () => {
  it("open the palette they name, or the full one", () => {
    expect(placeFromHash("#galle-lighthouse/zorn")).toEqual({
      painting: "galle-lighthouse",
      palette: "zorn",
    });
    expect(placeFromHash("#tube-train/nope")?.palette).toBe("full");
    expect(placeFromHash("#free")?.painting).toBe("free");
    expect(placeFromHash("#nothing")).toBeNull();
  });
});

describe("import", () => {
  it("reads palette JSON wrapped in an AI's chatter", () => {
    const d = parseImport(
      'Here you go: {"painting":"tube-train","palette":"zorn","tubes":["phthalo-blue","bogus"],"piles":[{"name":"Sea","parts":[{"tube":"phthalo-blue","parts":1.4},{"tube":"bogus","parts":2}]}]} Enjoy!',
      "x",
    );
    expect(d.place).toEqual({ painting: "tube-train", palette: "zorn" });
    expect(d.tubes).toEqual(["phthalo-blue"]);
    expect(d.piles).toEqual([
      { id: "mx0", name: "Sea", parts: [{ tube: "phthalo-blue", parts: 1 }] },
    ]);
  });

  it("refuses text that is not palette JSON", () => {
    expect(() => parseImport("no json here", "x")).toThrow();
  });
});

describe("mixing", () => {
  // The worked palettes were fitted by tools/fit-palettes.cjs with the same
  // spectral.js and tube strengths: the app must reproduce every colour.
  it("matches every worked-out colour in the generated data", () => {
    let n = 0;
    for (const p of PAINTINGS)
      for (const pal of Object.values(p.palettes))
        if (pal.worked)
          for (const c of pal.colours) {
            expect(
              mixParts(c.parts.map((q) => ({ tube: q.tube!, parts: q.v }))),
            ).toBe(c.result);
            n++;
          }
    expect(n).toBeGreaterThan(40);
  });
});
