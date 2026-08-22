# Design: Phase 1 — Local-First File Conversion Platform

## Technical Approach

One `Converter` contract, implemented per format family, consumed identically
by `apps/web`, `packages/cli`, and (later) an MCP server. Every converter
runs on WASM or pure-JS libraries that execute the same in the browser and in
Node — no server-side conversion code exists. This directly implements the
proposal's local-first approach and every spec's "Local Execution" /
"Client-Side Processing" requirement.

## Architecture Decisions

### Decision: Monorepo tooling

**Choice**: npm workspaces.
**Alternatives considered**: pnpm workspaces, Turborepo/Nx.
**Rationale**: 5 packages total — npm (already installed) handles this with
zero extra tooling. Add Turborepo only if build/test times become a real
problem (YAGNI).

### Decision: Image codec

**Choice**: jSquash (WASM: mozjpeg, webp, avif, resize), same module in
browser and Node.
**Alternatives considered**: `sharp` (native binary — breaks the "runs
identically in browser and Node" requirement), browser Canvas API only
(no AVIF, no Node support).
**Rationale**: only actively-maintained option that is WASM (not native) and
covers all four target formats.

### Decision: Office-document conversion (resolves the proposal's spike)

**Choice**: Scope phase 1 to DOCX→text/HTML (via `mammoth`, pure JS) and
spreadsheet interconversion — XLSX/CSV/ODS (via `SheetJS`/`xlsx`, pure JS).
Both run unmodified in browser and Node, no WASM blob needed.
**Alternatives considered**: LibreOffice-compiled-to-WASM — rejected, no
production-ready build exists at reasonable size/fidelity/maintenance.
Full DOCX-with-layout round-trip and PPTX read support — rejected for phase 1,
no mature library.
**Rationale**: mammoth + SheetJS are mature, lightweight, and fit the shared
browser/Node architecture without inventing a research project. This resolves
`core-document`'s "Scoped Office Document Conversion" requirement concretely.

### Decision: ffmpeg.wasm build

**Choice**: single-threaded `@ffmpeg/core` build.
**Alternatives considered**: multi-threaded `@ffmpeg/core-mt` (faster, but
requires COOP/COEP cross-origin-isolation headers on every page — extra
deployment complexity for marginal phase-1 benefit).
**Rationale**: ship the simple, header-free build first; revisit
multi-threaded only if conversion speed becomes a real complaint.

### Decision: Lazy loading

**Choice**: a `formatRegistry` maps `{inputFormat, outputFormat} → () =>
import('@easyfile/core-x')`. The web app calls the loader only after the user
picks a target format; bundlers code-split on `import()` automatically. The
CLI imports eagerly (no bundle-size concern in Node).
**Alternatives considered**: static imports of all core packages — rejected,
directly violates `core-media`'s "On-Demand Engine Loading" requirement.

## Data Flow

    File (browser or CLI)
        │
        ▼
    formatRegistry.resolve(input, target) ──→ dynamic import of the right
        │                                      core-* package
        ▼
    Converter.convert(bytes, input, target) ──→ WASM/pure-JS codec runs
        │                                        locally
        ▼
    ConversionResult { output bytes } ──→ download (web) / write file (CLI)

No network hop anywhere in this path.

## File Changes

| File | Action | Description |
|------|--------|--------------|
| `package.json` | Create | Root workspace config (npm workspaces) |
| `packages/core/core-image/` | Create | jSquash-based converter, implements `Converter` |
| `packages/core/core-document/` | Create | pdf-lib + mammoth + SheetJS, implements `Converter` |
| `packages/core/core-media/` | Create | ffmpeg.wasm-based converter, implements `Converter` |
| `packages/core/shared/` | Create | `Converter` interface, `formatRegistry`, shared types |
| `packages/cli/` | Create | argv parsing (Node `parseArgs`), calls `formatRegistry` |
| `apps/web/` | Create | Next.js App Router UI, drag-drop, calls `formatRegistry` |
| `LICENSE` | Create | MIT |
| `vitest.config.ts` | Create | Root test config, per-workspace projects |

## Interfaces / Contracts

```typescript
interface ConversionResult {
  success: boolean;
  output?: Uint8Array;
  outputFormat?: string;
  error?: string;
}

interface Converter {
  supportedInputFormats: string[];
  supportedOutputFormats(input: string): string[];
  convert(
    input: Uint8Array,
    inputFormat: string,
    outputFormat: string,
    options?: Record<string, unknown>
  ): Promise<ConversionResult>;
}
```
Every `core-*` package exports one object implementing `Converter`. The CLI,
web app, and future MCP server depend only on this interface, never on a
package's internals.

## Testing Strategy

| Layer | What to Test | Approach |
|-------|--------------|----------|
| Unit | Each `Converter.convert()` per format pair, corrupted-input rejection | Vitest, fixture files, runs in Node (WASM works there too) |
| Integration | CLI end-to-end conversion, JSON output mode, offline run | Vitest + `child_process` invoking the built CLI |
| E2E | Drag-drop → convert → download, and "no upload" network assertion | Playwright — its network-request assertions directly verify the Local/Client-Side Processing requirement |

## Threat Matrix

N/A — no routing, shell, subprocess, VCS/PR automation, executable-file
classification, or process-integration boundary. All conversion runs inside
WASM/pure-JS library calls; nothing spawns external processes or shells out.

## Migration / Rollout

No migration required (greenfield). Core packages publish to npm as `0.x`
once each has passing tests; `apps/web` deploys to Vercel once the user's
account is ready (already tracked as a proposal dependency).

## Open Questions

- [ ] Default resize/quality values for `core-image` — non-blocking, pick
      sane defaults during implementation
- [ ] PPTX read support has no planned library — stays deferred past phase 1
