import { describe, expect, it } from "vitest";
import decodePng from "@jsquash/png/decode.js";
import { init as initPngDecode } from "@jsquash/png/decode.js";
import { renderPdfToPngPages } from "./pdfRender.js";
import { makeColoredPagesPdf } from "./testFixtures.js";
import { loadNodeWasmBytes } from "@easyfile/shared/wasmLoader";

async function decodeCenterPixel(png: Uint8Array): Promise<number[]> {
  await initPngDecode(
    await loadNodeWasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
  );
  const image = await decodePng(png.buffer as ArrayBuffer);
  const cx = Math.floor(image.width / 2);
  const cy = Math.floor(image.height / 2);
  const idx = (cy * image.width + cx) * 4;
  return Array.from(image.data.slice(idx, idx + 4));
}

describe("renderPdfToPngPages", () => {
  it("renders every page as PNG, in original page order", async () => {
    const red: [number, number, number] = [1, 0, 0];
    const green: [number, number, number] = [0, 1, 0];
    const blue: [number, number, number] = [0, 0, 1];
    const pdf = await makeColoredPagesPdf([red, green, blue]);

    const pages = await renderPdfToPngPages(pdf);

    expect(pages).toHaveLength(3);
    // PDFium's page.number is 0-indexed.
    expect(pages.map((p) => p.pageNumber)).toEqual([0, 1, 2]);

    const [p1, p2, p3] = await Promise.all(
      pages.map((p) => decodeCenterPixel(p.png)),
    );
    expect(p1).toEqual([255, 0, 0, 255]);
    expect(p2).toEqual([0, 255, 0, 255]);
    expect(p3).toEqual([0, 0, 255, 255]);
  });
});
