# Tasks: Phase 1 — Local-First File Conversion Platform

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 2500–3500 (6 packages, WASM wiring, tests) |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 → PR 2 → PR 3 → PR 4 → PR 5 → PR 6 |
| Delivery strategy | ask-on-risk |
| Chain strategy | stacked-to-main |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | PR | Focused test command | Runtime harness | Rollback boundary |
|---|---|---|---|---|---|
| 1 | Foundation: workspaces, `Converter` interface, `formatRegistry` skeleton | PR 1 | `npm test -w packages/core/shared` | N/A — types only, no runtime behavior | Revert root config + delete `core/shared` |
| 2 | `core-image`: jSquash converter | PR 2 | `npm test -w packages/core/core-image` | Node script: convert sample PNG→WebP | Delete package, unregister |
| 3 | `core-document`: pdf-lib + mammoth + SheetJS | PR 3 | `npm test -w packages/core/core-document` | Node script: PDF→PNG, DOCX→HTML | Delete package, unregister |
| 4 | `core-media`: ffmpeg.wasm converter | PR 4 | `npm test -w packages/core/core-media` | Node script: MP4→WebM | Delete package, unregister |
| 5 | `cli`: wraps `formatRegistry` | PR 5 | `npm test -w packages/cli` | Run built CLI on a sample file | Delete `packages/cli` |
| 6 | `apps/web`: drag-drop UI + Playwright E2E | PR 6 | `npm test -w apps/web` + `npx playwright test` | Playwright: drop → convert → download | Delete `apps/web` |

## Phase 1: Foundation

- [x] 1.1 Root `package.json` with npm workspaces (`packages/core/*`, `packages/cli`, `apps/web`)
- [x] 1.2 Root `tsconfig.json` (strict) + `vitest.config.ts` (per-workspace projects)
- [x] 1.3 `LICENSE` (MIT), update root `README.md`
- [x] 1.4 `packages/core/shared`: `Converter`/`ConversionResult` interfaces, empty `formatRegistry`
- [x] 1.5 Test: `formatRegistry.resolve()` throws clearly for an unregistered format pair

## Phase 2: core-image

- [x] 2.1 `packages/core/core-image`: jSquash dep, `Converter` for PNG/JPEG/WebP/AVIF
- [x] 2.2 Resize option (width/height/scale, aspect ratio preserved by default)
- [x] 2.3 Register in `formatRegistry` as a dynamic `import()` loader
- [x] 2.4 Test: PNG→WebP dimensions match; corrupted input rejected, no partial output
- [x] 2.5 Test: resize preserves aspect ratio; solo bundle excludes `core-media`

## Phase 3: core-document

- [x] 3.1 `packages/core/core-document`: pdf-lib — PDF→image, image→PDF, merge/split
- [x] 3.2 mammoth dep — DOCX→HTML/text
- [x] 3.3 SheetJS dep — XLSX/CSV/ODS interconversion
- [x] 3.4 Explicit rejection for unsupported office formats (e.g. PPTX), named error
- [x] 3.5 Register in `formatRegistry`
- [x] 3.6 Test: multi-page PDF→PNG page order; merge rejects password-protected PDF; unsupported office format rejected cleanly

## Phase 4: core-media

- [x] 4.1 `packages/core/core-media`: `@ffmpeg/ffmpeg` + `@ffmpeg/core` (single-threaded) for browser; `ffmpeg-static` + child_process for Node (see PR notes — the official package refuses to run in Node at all)
- [x] 4.2 Video (MP4↔WebM) and audio (MP3/WAV/OGG) conversion
- [x] 4.3 Progress callback surfaced through convert options (browser: wired via native event; Node: accepted but not yet implemented, SHOULD not MUST)
- [x] 4.4 Register in `formatRegistry` as a dynamic `import()` loader — never eager
- [x] 4.5 Test: A/V sync preserved (duration-match proxy); unsupported/corrupted input named error; engine not fetched until invoked

## Phase 5: CLI

- [ ] 5.1 `packages/cli`: argv parsing (Node `parseArgs`) for input path + target format
- [ ] 5.2 Format auto-detection from content; reject unsupported input, list supported formats
- [ ] 5.3 `--json` machine-readable output mode
- [ ] 5.4 Test: end-to-end conversion produces expected file; JSON mode emits one parseable object; runs offline

## Phase 6: Web app

Note: done ahead of Phase 5 (CLI) per explicit user request — wanted to see
the dev-mode result before wiring Vercel CI/CD. Phase 5 (CLI) still pending.

- [x] 6.1 Scaffold `apps/web` (Next.js App Router), drag-and-drop + file-picker
- [x] 6.2 Wire format selection to `formatRegistry`'s supported outputs for detected input
- [x] 6.3 Wire conversion trigger (lazy `import()`), result download (progress display: browser engine only — core-media/ffmpeg isn't wired into this UI yet, see Deviations)
- [x] 6.4 Error UI for failed/unsupported conversions
- [ ] 6.5 Vercel deploy config — next up, separate from this PR per user's request
- [x] 6.6 Playwright E2E: drop→convert→download; assert zero network requests carry file bytes (verified for real in Chromium, not just written)
