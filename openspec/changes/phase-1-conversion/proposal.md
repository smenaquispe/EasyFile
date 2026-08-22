# Proposal: Phase 1 — Local-First File Conversion Platform

## Intent

EasyFile is an open-source alternative to ILovePDF: a file-conversion platform where
conversions run entirely on the user's own device — browser or CLI — instead of a
server. This proposal covers the initial platform: the core conversion engine and the
three surfaces that consume it (web, CLI, library).

## Scope

### In Scope
- Core conversion engine (`packages/core`) covering four format families: images,
  documents/PDF, audio, video — WASM codecs so identical code runs in-browser and Node.
- CLI (`packages/cli`) — thin wrapper exposing the engine as a local command.
- Web app (`apps/web`, Next.js) — drag-and-drop UI on Vercel; no file upload to a
  server, all processing client-side.
- npm workspace monorepo, TypeScript, Vitest, MIT license.

### Out of Scope
- Editing operations (crop, merge, trim, watermark, etc.) — deferred to phase 2.
- Agent-facing MCP server (`packages/mcp`) — deferred until the core engine is stable.
- Vercel account/deployment itself (pending on the user's side).
- Batch/queue UX polish.

## Capabilities

### New Capabilities
- `core-image`: image conversion/resizing (PNG/JPG/WebP/AVIF) via WASM codecs (jSquash).
- `core-document`: PDF operations and PDF↔image via pdf-lib; office-document
  (docx/xlsx/pptx) conversion — approach unresolved, needs a research spike (see Risks).
- `core-media`: audio/video conversion via ffmpeg.wasm.
- `cli`: command-line interface wrapping the core packages.
- `web-app`: Next.js UI for drag-and-drop local conversion, deployed to Vercel.

### Modified Capabilities
- None (greenfield project).

## Approach

Local-first architecture: one core engine built on WASM codecs runs unmodified in the
browser and in Node, so web, CLI, library, and agent usage share the same conversion
code and no file ever leaves the user's device. Monorepo via npm workspaces:

```
apps/web        → Next.js UI, imports packages/core, deployed to Vercel
packages/core    → core-image / core-document / core-media sub-packages, framework-agnostic TS
packages/cli     → thin argv wrapper over core packages
```

Each format family ships as an independently-loadable sub-package so the web app only
downloads the WASM codec for the conversion the user actually picked — important given
ffmpeg.wasm alone is roughly 25MB.

## Affected Areas

| Area | Impact | Description |
|------|--------|--------------|
| `packages/core` | New | Conversion engine, WASM-based, 3 sub-packages |
| `packages/cli` | New | CLI wrapper |
| `apps/web` | New | Next.js web app |
| `openspec/` | New | SDD tracking for this and future changes |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| No mature, production-ready WASM engine exists for full office-document (docx/xlsx/pptx) conversion with good fidelity | High | Research spike in `sdd-explore` before committing; may need to scope down (e.g. docx/odt via pandoc-wasm) instead of full Office fidelity |
| ffmpeg.wasm bundle size hurts first-load web UX | Medium | Lazy-load per-converter, not loaded until the user picks an audio/video conversion |
| Four format families in one phase is a large surface to build and test | Medium | Sub-packages ship and get tested independently; tasks phase sequences them (images first, lowest risk, through media last) |

## Rollback Plan

Each sub-package is independent and additive — no shared mutable state or migrations.
Removing a broken format family means deleting its sub-package and its entry in the
CLI/web format registry; the rest of the platform keeps working.

## Dependencies

- Vercel account (pending — deployment step only, doesn't block building/testing locally)

## Success Criteria

- [ ] `packages/core` converts at least one file per format family (image, PDF, audio,
      video) correctly in both a Node test and a browser smoke test
- [ ] `packages/cli` runs a conversion end-to-end from the terminal with zero network calls
- [ ] `apps/web` performs a conversion fully client-side (no file bytes in any network request)
- [ ] Office-document approach is resolved (implemented or explicitly re-scoped) before phase close
