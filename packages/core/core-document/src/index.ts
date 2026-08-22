import { formatRegistry } from "@easyfile/shared";
import { documentConverter } from "./converter.js";

export { documentConverter } from "./converter.js";
export type { DocumentConvertOptions } from "./converter.js";
export { renderPdfToPngPages, type RenderedPage } from "./pdfRender.js";
export {
  imagesToPdf,
  mergePdfs,
  splitPdf,
  type EmbeddableImage,
} from "./pdfOps.js";
export {
  docxToHtml,
  docxToText,
  convertSpreadsheet,
  SPREADSHEET_FORMATS,
  type SpreadsheetFormat,
} from "./officeConvert.js";

formatRegistry.register({
  id: "core-document",
  inputFormats: [...documentConverter.supportedInputFormats],
  outputFormats: [
    ...new Set(
      documentConverter.supportedInputFormats.flatMap((f) =>
        documentConverter.supportedOutputFormats(f),
      ),
    ),
  ],
  load: async () => documentConverter,
});
