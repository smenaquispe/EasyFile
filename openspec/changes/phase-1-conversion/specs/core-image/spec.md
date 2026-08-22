# Core Image Specification

## Purpose

Convert and resize raster image formats (PNG, JPEG, WebP, AVIF) entirely on the
caller's own device via WASM codecs, with identical behavior in the browser and
in Node.

## Requirements

### Requirement: Format Conversion

The system MUST convert an input image between PNG, JPEG, WebP, and AVIF while
preserving visual content.

#### Scenario: Convert a valid image

- GIVEN a valid PNG file
- WHEN the caller requests conversion to WebP
- THEN the output MUST be a valid WebP file with matching pixel dimensions

#### Scenario: Reject a corrupted input

- GIVEN a corrupted or unreadable image file
- WHEN conversion is requested
- THEN the system MUST fail with a descriptive error
- AND MUST NOT produce a partial or zero-byte output file

### Requirement: Local Execution

The system MUST perform all decoding/encoding using WASM codecs running on the
caller's own CPU and MUST NOT transmit file bytes over the network.

#### Scenario: No network transmission

- GIVEN a browser session performing a conversion
- WHEN the conversion runs
- THEN no network request MUST contain the image bytes

### Requirement: Resize Support

The system SHOULD support resizing as part of a conversion, by target width,
height, or scale factor.

#### Scenario: Resize with preserved aspect ratio

- GIVEN an image larger than a requested target width
- WHEN resize is requested alongside conversion
- THEN the output width MUST match the target
- AND the aspect ratio MUST be preserved by default

### Requirement: Independent Codec Loading

The system MUST be importable independently of `core-document` and `core-media`
so a consumer only pays for the codec it uses.

#### Scenario: Isolated bundle

- GIVEN a web app that imports only `core-image`
- WHEN it builds a production bundle
- THEN the `core-media` ffmpeg.wasm engine MUST NOT be included in that bundle
