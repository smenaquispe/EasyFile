import mammoth from "mammoth";
import * as XLSX from "xlsx";

export async function docxToHtml(bytes: Uint8Array): Promise<string> {
  const result = await mammoth.convertToHtml({
    buffer: Buffer.from(bytes),
  });
  return result.value;
}

export async function docxToText(bytes: Uint8Array): Promise<string> {
  const result = await mammoth.extractRawText({
    buffer: Buffer.from(bytes),
  });
  return result.value;
}

export const SPREADSHEET_FORMATS = ["xlsx", "csv", "ods"] as const;
export type SpreadsheetFormat = (typeof SPREADSHEET_FORMATS)[number];

const BOOK_TYPE: Record<SpreadsheetFormat, XLSX.BookType> = {
  xlsx: "xlsx",
  csv: "csv",
  ods: "ods",
};

/** Interconverts XLSX/CSV/ODS by reading into a workbook and re-writing it. */
export function convertSpreadsheet(
  bytes: Uint8Array,
  outputFormat: SpreadsheetFormat,
): Uint8Array {
  const workbook = XLSX.read(bytes, { type: "array" });
  const output = XLSX.write(workbook, {
    type: "array",
    bookType: BOOK_TYPE[outputFormat],
  });
  return new Uint8Array(output as ArrayBuffer);
}
