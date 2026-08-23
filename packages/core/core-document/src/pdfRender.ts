import { PDFiumLibrary } from "@hyzyla/pdfium";
import encodePng from "@jsquash/png/encode.js";
import { init as initPngEncode } from "@jsquash/png/encode.js";
import { isNode } from "@easyfile/shared";
import { loadNodeWasmBytes } from "@easyfile/shared/wasmLoader";

let pngEncoderReady: Promise<void> | undefined;

function ensurePngEncoderReady(): Promise<void> {
  pngEncoderReady ??= (async () => {
    if (isNode) {
      await initPngEncode(
        await loadNodeWasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      );
    }
    // In the browser, encodePng's default bootstrap (fetch + import.meta.url)
    // works unmodified — no init call needed there.
  })();
  return pngEncoderReady;
}

export interface RenderedPage {
  pageNumber: number;
  png: Uint8Array;
  width: number;
  height: number;
}

/**
 * Renders every page of a PDF to a PNG, using PDFium (WASM, Google's own
 * renderer) for rasterization and jSquash (WASM) for PNG encoding — no
 * native `canvas`/`sharp` dependency.
 *
 * Note: PDFium's page.render({render: "bitmap"}) already returns RGBA
 * bytes despite the library's "BGRA" colorSpace naming — it applies
 * PDFium's REVERSE_BYTE_ORDER flag internally. Verified by round-tripping
 * a known solid-color rectangle before writing this; do not "fix" this by
 * adding a channel swap.
 */
export async function renderPdfToPngPages(
  pdfBytes: Uint8Array,
  options: { scale?: number } = {},
): Promise<RenderedPage[]> {
  await ensurePngEncoderReady();

  const library = await PDFiumLibrary.init();
  try {
    const document = await library.loadDocument(pdfBytes);
    try {
      const pages: RenderedPage[] = [];
      for (const page of document.pages()) {
        const rendered = await page.render({
          scale: options.scale ?? 2,
          render: "bitmap",
        });
        const png = await encodePng({
          data: new Uint8ClampedArray(rendered.data),
          width: rendered.width,
          height: rendered.height,
          colorSpace: "srgb",
        });
        pages.push({
          pageNumber: page.number,
          png: new Uint8Array(png),
          width: rendered.width,
          height: rendered.height,
        });
      }
      return pages;
    } finally {
      document.destroy();
    }
  } finally {
    library.destroy();
  }
}
