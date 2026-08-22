# Web App Specification

## Purpose

Provide a drag-and-drop web UI, deployed on Vercel, that performs every
conversion entirely in the visitor's browser using the core packages — no
file is ever uploaded to a server.

## Requirements

### Requirement: Client-Side Processing

The system MUST perform the selected conversion entirely in the browser
using the core packages and MUST NOT upload the source file to any server.

#### Scenario: No upload occurs

- GIVEN a visitor converts a file in the web app
- WHEN the conversion runs
- THEN no network request MUST contain the source file's bytes

### Requirement: File Selection

The system MUST let the visitor select a file via drag-and-drop or a file
picker.

#### Scenario: Drag-and-drop selection

- GIVEN a visitor drags a supported file onto the drop zone
- WHEN the file is dropped
- THEN the system MUST accept it and show the available target formats

### Requirement: Format Selection

The system MUST let the visitor choose an output format from the set
supported for the detected input format.

#### Scenario: Unsupported target format hidden

- GIVEN an input file of a given detected format
- WHEN the visitor views target format options
- THEN only formats the matching core package actually supports MUST be
  offered

### Requirement: Result Download

The system MUST let the visitor download the converted file directly from
the browser once conversion completes.

#### Scenario: Download after conversion

- GIVEN a conversion has completed successfully
- WHEN the visitor clicks download
- THEN the browser MUST save the converted file with a filename reflecting
  the new format

#### Scenario: Conversion failure is visible

- GIVEN a conversion fails (unsupported or corrupted input)
- WHEN the failure occurs
- THEN the UI MUST show a clear error message
- AND MUST NOT leave the visitor without feedback
