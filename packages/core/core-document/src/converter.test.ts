import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { documentConverter } from "./converter.js";
import { makeMinimalDocx, makeSinglePagePdf } from "./testFixtures.js";

describe("documentConverter", () => {
  it("converts a PDF page to PNG", async () => {
    const pdf = await makeSinglePagePdf();

    const result = await documentConverter.convert(pdf, "pdf", "png");

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("png");
    expect(result.output?.byteLength).toBeGreaterThan(0);
  });

  it("converts a PNG into a single-page PDF", async () => {
    const pdf = await makeSinglePagePdf();
    const rendered = await documentConverter.convert(pdf, "pdf", "png");

    const result = await documentConverter.convert(
      rendered.output!,
      "png",
      "pdf",
    );

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("pdf");
  });

  it("converts DOCX to HTML and to plain text", async () => {
    const docx = makeMinimalDocx("Hello EasyFile");

    const html = await documentConverter.convert(docx, "docx", "html");
    const text = await documentConverter.convert(docx, "docx", "text");

    expect(html.success).toBe(true);
    expect(new TextDecoder().decode(html.output)).toContain("Hello EasyFile");
    expect(text.success).toBe(true);
    expect(new TextDecoder().decode(text.output)).toContain("Hello EasyFile");
  });

  it("interconverts spreadsheet formats", async () => {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([["a", "b"], [1, 2]]);
    XLSX.utils.book_append_sheet(workbook, sheet, "Sheet1");
    const xlsxBytes = new Uint8Array(
      XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer,
    );

    const result = await documentConverter.convert(xlsxBytes, "xlsx", "csv");

    expect(result.success).toBe(true);
    expect(new TextDecoder().decode(result.output)).toContain("a,b");
  });

  it("rejects an unsupported office format explicitly, with no output", async () => {
    const result = await documentConverter.convert(
      new Uint8Array([1, 2, 3]),
      "pptx",
      "pdf",
    );

    expect(result.success).toBe(false);
    expect(result.output).toBeUndefined();
    expect(result.error).toMatch(/pptx/);
  });
});
