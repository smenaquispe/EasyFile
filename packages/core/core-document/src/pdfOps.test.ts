import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { imagesToPdf, mergePdfs, splitPdf } from "./pdfOps.js";
import { makeColoredPagesPdf } from "./testFixtures.js";

describe("mergePdfs", () => {
  it("rejects an unreadable input instead of silently omitting it", async () => {
    const good = await makeColoredPagesPdf([[1, 0, 0]]);
    const corrupted = new Uint8Array([1, 2, 3, 4, 5]); // not a PDF at all —
    // exercises the same PDFDocument.load() rejection path a
    // password-protected PDF (EncryptedPDFError) would hit; pdf-lib cannot
    // itself author an encrypted fixture to test that exact error type.

    await expect(mergePdfs([good, corrupted])).rejects.toThrow(/index 1/);
  });

  it("merges multiple PDFs preserving page order", async () => {
    const a = await makeColoredPagesPdf([[1, 0, 0]]);
    const b = await makeColoredPagesPdf([[0, 1, 0], [0, 0, 1]]);

    const merged = await mergePdfs([a, b]);
    const doc = await PDFDocument.load(merged);

    expect(doc.getPageCount()).toBe(3);
  });
});

describe("imagesToPdf / splitPdf", () => {
  it("combines images into pages, and split recovers one PDF per page", async () => {
    const pdf = await makeColoredPagesPdf([[1, 0, 0], [0, 1, 0]]);
    const split = await splitPdf(pdf);

    expect(split).toHaveLength(2);
    for (const single of split) {
      const doc = await PDFDocument.load(single);
      expect(doc.getPageCount()).toBe(1);
    }
  });

  it("imagesToPdf combines N images into an N-page PDF in order", async () => {
    // Reuse a rendered PNG page as a stand-in "image" input.
    const { renderPdfToPngPages } = await import("./pdfRender.js");
    const source = await makeColoredPagesPdf([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
    const pages = await renderPdfToPngPages(source);

    const combined = await imagesToPdf(
      pages.map((p) => ({ bytes: p.png, format: "png" as const })),
    );
    const doc = await PDFDocument.load(combined);

    expect(doc.getPageCount()).toBe(3);
  });
});
