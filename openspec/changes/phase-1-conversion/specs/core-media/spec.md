# Core Media Specification

## Purpose

Convert audio and video formats entirely on the caller's own device via
ffmpeg.wasm, loaded on demand to avoid penalizing users who never convert
media.

## Requirements

### Requirement: Video Format Conversion

The system MUST convert between common video containers/codecs (for example
MP4 and WebM) while preserving audio/video synchronization.

#### Scenario: Convert a valid video

- GIVEN a valid MP4 file with audio and video streams
- WHEN converted to WebM
- THEN the output MUST be a playable WebM file with audio and video in sync

#### Scenario: Reject unsupported codec

- GIVEN a video file using a codec the engine does not support
- WHEN conversion is requested
- THEN the system MUST fail with a descriptive error naming the unsupported codec

### Requirement: Audio Format Conversion

The system MUST convert between common audio formats (for example MP3, WAV,
OGG).

#### Scenario: Convert a valid audio file

- GIVEN a valid WAV file
- WHEN converted to MP3
- THEN the output MUST be a playable MP3 file with matching duration

### Requirement: On-Demand Engine Loading

The system MUST NOT download the ffmpeg.wasm engine until the caller
actually initiates an audio or video conversion.

#### Scenario: Engine not fetched on page load

- GIVEN a web app that includes `core-media` as a dependency
- WHEN the page loads without the user selecting a media conversion
- THEN no ffmpeg.wasm asset MUST be fetched

### Requirement: Progress Reporting

The system SHOULD report conversion progress, since local audio/video
conversion can take significant time.

#### Scenario: Progress updates during a long conversion

- GIVEN a video conversion in progress
- WHEN the conversion has processed part of the file
- THEN the caller SHOULD receive a progress update expressed as a percentage
  or elapsed ratio
