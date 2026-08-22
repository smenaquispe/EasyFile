import type { ConversionResult, Converter } from "@easyfile/shared";
import { renderPdfToPngPages } from "./pdfRender.js";
import { imagesToPdf } from "./pdfOps.js";
import {
  SPREADSHEET_FORMATS,
  convertSpreadsheet,
  docxToHtml,
  docxToText,
  type SpreadsheetFormat,
} from "./officeConvert.js";

const INPUT_FORMATS = [
  "pdf",
  "png",
  "jpeg",
  "docx",
  ...SPREADSHEET_FORMATS,
] as const;

function isSpreadsheetFormat(value: string): value is SpreadsheetFormat {
  return (SPREADSHEET_FORMATS as readonly string[]).includes(value);
}

function outputFormatsFor(inputFormat: string): string[] {
  if (inputFormat === "pdf") return ["png"];
  if (inputFormat === "png" || inputFormat === "jpeg") return ["pdf"];
  if (inputFormat === "docx") return ["html", "text"];
  if (isSpreadsheetFormat(inputFormat)) {
    return SPREADSHEET_FORMATS.filter((f) => f !== inputFormat);
  }
  return [];
}

export interface DocumentConvertOptions {
  /** Which PDF page to render (0-indexed). Defaults to 0.
   *  For every page, use `renderPdfToPngPages` directly. */
  page?: number;
}

export const documentConverter: Converter = {
  supportedInputFormats: [...INPUT_FORMATS],
  supportedOutputFormats: outputFormatsFor,

  async convert(
    input,
    inputFormat,
    outputFormat,
    options = {},
  ): Promise<ConversionResult> {
    try {
      if (inputFormat === "pdf" && outputFormat === "png") {
        const pageIndex = (options as DocumentConvertOptions).page ?? 0;
        const pages = await renderPdfToPngPages(input);
        const rendered = pages[pageIndex];
        if (!rendered) {
          return {
            success: false,
            error: `PDF has no page ${pageIndex} (page count: ${pages.length})`,
          };
        }
        return { success: true, output: rendered.png, outputFormat: "png" };
      }

      if ((inputFormat === "png" || inputFormat === "jpeg") && outputFormat === "pdf") {
        const pdf = await imagesToPdf([{ bytes: input, format: inputFormat }]);
        return { success: true, output: pdf, outputFormat: "pdf" };
      }

      if (inputFormat === "docx" && outputFormat === "html") {
        const html = await docxToHtml(input);
        return {
          success: true,
          output: new TextEncoder().encode(html),
          outputFormat: "html",
        };
      }

      if (inputFormat === "docx" && outputFormat === "text") {
        const text = await docxToText(input);
        return {
          success: true,
          output: new TextEncoder().encode(text),
          outputFormat: "text",
        };
      }

      if (isSpreadsheetFormat(inputFormat) && isSpreadsheetFormat(outputFormat)) {
        return {
          success: true,
          output: convertSpreadsheet(input, outputFormat),
          outputFormat,
        };
      }

      return {
        success: false,
        error: `Unsupported format pair: "${inputFormat}" -> "${outputFormat}"`,
      };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  },
};
