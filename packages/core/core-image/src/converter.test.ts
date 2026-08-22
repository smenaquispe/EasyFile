import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import decodeWebp from "@jsquash/webp/decode.js";
import decodePng from "@jsquash/png/decode.js";
import { imageConverter } from "./converter.js";
import { ensureNodeCodecsReady } from "./nodeCodecs.js";
import { makeSolidPng } from "./testFixtures.js";

beforeAll(async () => {
  await ensureNodeCodecsReady();
});

describe("imageConverter", () => {
  it("converts PNG to WebP preserving pixel dimensions", async () => {
    const png = makeSolidPng(4, 3, [255, 0, 0, 255]);

    const result = await imageConverter.convert(
      new Uint8Array(png),
      "png",
      "webp",
    );

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("webp");
    const decoded = await decodeWebp(result.output!.buffer as ArrayBuffer);
    expect(decoded.width).toBe(4);
    expect(decoded.height).toBe(3);
  });

  it("rejects a corrupted input without producing output", async () => {
    const garbage = new Uint8Array([1, 2, 3, 4, 5]);

    const result = await imageConverter.convert(garbage, "png", "webp");

    expect(result.success).toBe(false);
    expect(result.output).toBeUndefined();
    expect(result.error).toBeTruthy();
  });

  it("resizes preserving aspect ratio when only width is given", async () => {
    const png = makeSolidPng(4, 2, [0, 255, 0, 255]); // 2:1 ratio

    const result = await imageConverter.convert(
      new Uint8Array(png),
      "png",
      "png",
      { width: 8 },
    );

    expect(result.success).toBe(true);
    const decoded = await decodePng(result.output!.buffer as ArrayBuffer);
    expect(decoded.width).toBe(8);
    expect(decoded.height).toBe(4);
  });

  it("does not depend on core-media (independent codec loading)", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf-8"),
    ) as { dependencies?: Record<string, string> };
    const deps = Object.keys(pkg.dependencies ?? {});
    expect(deps.some((d) => d.includes("core-media"))).toBe(false);
  });
});
