import { describe, expect, it } from "vitest";
import { addressOfView, viewInAddress } from "@/lib/frame-address";

const PAGE = "https://example.test/demos/charts/bar-chart";

describe("a card's view in the address", () => {
  it("names the open tab and the one inside it, and reads them back", () => {
    const code = { tab: "code", sub: "typescript" } as const;
    expect(addressOfView(PAGE, code)).toBe(`${PAGE}?view=code&tab=typescript`);
    expect(viewInAddress(addressOfView(PAGE, code))).toEqual(code);
    const file = { tab: "code", sub: "chart/Chart.tsx" } as const;
    expect(viewInAddress(addressOfView(PAGE, file))).toEqual(file);
  });

  it("leaves the preview's address bare, and other parameters alone", () => {
    expect(addressOfView(`${PAGE}?view=install&tab=pnpm`, { tab: "preview", sub: "pnpm" })).toBe(PAGE);
    expect(addressOfView("https://example.test/demos/maps/browse?map=asia", { tab: "code", sub: "svelte" })).toBe("https://example.test/demos/maps/browse?map=asia&view=code&tab=svelte");
    expect(viewInAddress(PAGE)).toBeNull();
    expect(viewInAddress(`${PAGE}?view=nonsense&tab=react`)).toBeNull();
  });

  it("names the card on a page with several, and asks no other card for the view", () => {
    const address = addressOfView("https://example.test/docs/data/format#xml", { tab: "code", sub: "react" }, "demo-xml");
    expect(address).toBe("https://example.test/docs/data/format?view=code&tab=react#demo-xml");
    expect(viewInAddress(address, "demo-xml")).toEqual({ tab: "code", sub: "react" });
    expect(viewInAddress(address, "demo-json")).toBeNull();
  });
});
