import { PDFDocument } from "pdf-lib";

export interface EmbeddableImage {
  bytes: Uint8Array;
  format: "png" | "jpeg";
}

/** Combines one or more images into a single PDF, one page per image, in order. */
export async function imagesToPdf(images: EmbeddableImage[]): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  for (const image of images) {
    const embedded =
      image.format === "png"
        ? await pdfDoc.embedPng(image.bytes)
        : await pdfDoc.embedJpg(image.bytes);
    const page = pdfDoc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: embedded.width,
      height: embedded.height,
    });
  }

  return pdfDoc.save();
}

/**
 * Merges multiple PDFs into one, preserving input order. Fails with a
 * descriptive, per-file error instead of silently dropping an unreadable
 * input (e.g. password-protected or corrupted) — pdf-lib's `load()` throws
 * `EncryptedPDFError` for encrypted PDFs and a generic error for malformed
 * ones; both are surfaced here rather than swallowed.
 */
export async function mergePdfs(pdfs: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();

  for (let i = 0; i < pdfs.length; i++) {
    let source: PDFDocument;
    try {
      source = await PDFDocument.load(pdfs[i]!);
    } catch (err) {
      throw new Error(
        `Failed to read PDF at index ${i} (possibly password-protected or corrupted): ${(err as Error).message}`,
      );
    }
    const copiedPages = await merged.copyPages(source, source.getPageIndices());
    for (const page of copiedPages) {
      merged.addPage(page);
    }
  }

  return merged.save();
}

/** Splits a PDF into one single-page PDF per page, in original order. */
export async function splitPdf(pdfBytes: Uint8Array): Promise<Uint8Array[]> {
  const source = await PDFDocument.load(pdfBytes);
  const outputs: Uint8Array[] = [];

  for (const pageIndex of source.getPageIndices()) {
    const single = await PDFDocument.create();
    const [copiedPage] = await single.copyPages(source, [pageIndex]);
    single.addPage(copiedPage!);
    outputs.push(await single.save());
  }

  return outputs;
}
