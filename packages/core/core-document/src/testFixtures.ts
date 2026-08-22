import { PDFDocument, rgb } from "pdf-lib";

let crcTable: Uint32Array | undefined;

function crc32(buf: Buffer): number {
  crcTable ??= (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Hand-rolled, dependency-free ZIP writer using STORED (uncompressed)
 * entries — a test fixture, not a general-purpose zip library. DOCX/XLSX
 * are ZIP archives, so this is enough to build a minimal valid DOCX by
 * hand for mammoth to parse in tests.
 */
function makeZip(files: { name: string; content: Buffer }[]): Buffer {
  const DOS_DATE = 0x21; // Jan 1 1980 — arbitrary but valid MS-DOS date
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, "ascii");
    const crc = crc32(file.content);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0, 6); // flags
    local.writeUInt16LE(0, 8); // method: stored
    local.writeUInt16LE(0, 10); // mod time
    local.writeUInt16LE(DOS_DATE, 12); // mod date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(file.content.length, 18); // compressed size
    local.writeUInt32LE(file.content.length, 22); // uncompressed size
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28); // extra length
    localParts.push(local, nameBuf, file.content);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0, 8); // flags
    central.writeUInt16LE(0, 10); // method
    central.writeUInt16LE(0, 12); // mod time
    central.writeUInt16LE(DOS_DATE, 14); // mod date
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(file.content.length, 20);
    central.writeUInt32LE(file.content.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30); // extra length
    central.writeUInt16LE(0, 32); // comment length
    central.writeUInt16LE(0, 34); // disk number start
    central.writeUInt16LE(0, 36); // internal attrs
    central.writeUInt32LE(0, 38); // external attrs
    central.writeUInt32LE(offset, 42); // local header offset
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + file.content.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const centralDirectoryOffset = offset;

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4); // disk number
  end.writeUInt16LE(0, 6); // disk with central dir
  end.writeUInt16LE(files.length, 8); // entries on this disk
  end.writeUInt16LE(files.length, 10); // total entries
  end.writeUInt32LE(centralDirectory.length, 12); // central dir size
  end.writeUInt32LE(centralDirectoryOffset, 16); // central dir offset
  end.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...localParts, centralDirectory, end]);
}

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

const RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

function documentXml(paragraphText: string): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body><w:p><w:r><w:t>${paragraphText}</w:t></w:r></w:p></w:body>
</w:document>`;
}

/** Minimal valid DOCX (a ZIP with the 3 required OOXML parts) for tests. */
export function makeMinimalDocx(paragraphText: string): Buffer {
  return makeZip([
    { name: "[Content_Types].xml", content: Buffer.from(CONTENT_TYPES_XML) },
    { name: "_rels/.rels", content: Buffer.from(RELS_XML) },
    { name: "word/document.xml", content: Buffer.from(documentXml(paragraphText)) },
  ]);
}

/** A multi-page PDF with a distinct solid color per page, for order checks. */
export async function makeColoredPagesPdf(
  colors: [number, number, number][],
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  for (const [r, g, b] of colors) {
    const page = pdfDoc.addPage([60, 60]);
    page.drawRectangle({ x: 0, y: 0, width: 60, height: 60, color: rgb(r, g, b) });
  }
  return pdfDoc.save();
}

export async function makeSinglePagePdf(): Promise<Uint8Array> {
  return makeColoredPagesPdf([[1, 0, 0]]);
}
