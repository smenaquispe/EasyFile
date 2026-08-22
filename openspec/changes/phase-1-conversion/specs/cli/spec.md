# CLI Specification

## Purpose

Expose the core conversion packages as a local command-line tool so any
user, script, or AI agent can convert files without a browser and without
network access.

## Requirements

### Requirement: Single-File Conversion Command

The system MUST accept an input file path and a target format, and MUST
produce the converted output on the local filesystem.

#### Scenario: Convert a file from the command line

- GIVEN a valid image file path and a target format of "webp"
- WHEN the CLI conversion command runs
- THEN a converted `.webp` file MUST exist at the expected output path

### Requirement: Format Auto-Detection

The system MUST detect the input format from file content and MUST reject
unsupported input formats with an error listing the supported formats.

#### Scenario: Unsupported input format

- GIVEN a file whose format is not supported by any core package
- WHEN the CLI is invoked on that file
- THEN the system MUST exit with a non-zero status
- AND MUST print an error listing the supported input formats

### Requirement: Scriptable Output

The system MUST support a machine-readable output mode (for example JSON on
stdout) so scripts and AI agents can parse the result without an interactive
prompt.

#### Scenario: JSON output mode

- GIVEN the CLI is invoked with the machine-readable output flag
- WHEN a conversion completes
- THEN stdout MUST contain a single parseable JSON object describing the
  result, including output path and success status

### Requirement: Offline Operation

The system MUST complete conversions with no network access required.

#### Scenario: Conversion succeeds without network

- GIVEN the CLI is run in an environment with no network connectivity
- WHEN a supported conversion is requested
- THEN the conversion MUST complete successfully
