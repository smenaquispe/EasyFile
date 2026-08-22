# Core Document Specification

## Purpose

Convert PDF and scoped document formats entirely on the caller's own device:
PDF↔image, PDF merge/split, and a deliberately limited office-document path
pending the WASM-fidelity research spike from the proposal's risk section.

## Requirements

### Requirement: PDF to Image

The system MUST render each page of a PDF into a raster image (PNG or JPEG)
at a caller-specified resolution.

#### Scenario: Multi-page render

- GIVEN a 3-page PDF
- WHEN converted to PNG
- THEN the system MUST produce 3 image files in original page order

### Requirement: Image to PDF

The system MUST combine one or more images into a single PDF, preserving the
input order as page order.

#### Scenario: Combine images

- GIVEN three image files selected in a specific order
- WHEN converted to PDF
- THEN the output PDF MUST contain 3 pages in that same order

### Requirement: PDF Merge and Split

The system MUST merge multiple PDFs into one document and MUST split a PDF
into per-page or range-based PDFs.

#### Scenario: Merge rejects unreadable input

- GIVEN one of several input PDFs is password-protected
- WHEN a merge is requested
- THEN the system MUST fail with a descriptive error
- AND MUST NOT silently omit that file from the merged output

### Requirement: Scoped Office Document Conversion

The system MAY convert plain-text-oriented office formats (for example
docx/odt) via a WASM-based converter. Full Office fidelity — complex layouts,
embedded objects, macros — is explicitly OUT of scope for phase 1 pending
resolution of the research spike; the system MUST clearly report when a
requested office conversion is unsupported rather than producing a corrupted
or silently-lossy file.

#### Scenario: Unsupported office conversion is explicit

- GIVEN an input format not covered by the scoped office-document converter
- WHEN conversion is requested
- THEN the system MUST reject the request with an error naming the
  unsupported format
- AND MUST NOT emit a partial or corrupted output file

### Requirement: Local Execution

The system MUST perform all document processing on the caller's own CPU and
MUST NOT transmit file bytes over the network.

#### Scenario: No network transmission

- GIVEN a browser session performing a PDF operation
- WHEN the operation runs
- THEN no network request MUST contain the document bytes
