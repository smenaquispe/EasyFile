# EasyFile

Open-source, local-first file conversion. Every conversion runs on your own
device — browser or CLI — no file is ever uploaded to a server. Usable as a
web app, a CLI, a library, or a tool for AI agents.

## Structure

```
apps/web/                Next.js web app (Vercel) — phase 6
packages/core/            Conversion engine, one sub-package per format family
  ├── shared/              Converter interface, format registry, WASM loader
  ├── core-image/           PNG/JPEG/WebP/AVIF (jSquash, WASM)
  ├── core-document/        PDF/DOCX/spreadsheets (PDFium, pdf-lib, mammoth, SheetJS)
  └── core-media/           Audio/video (ffmpeg.wasm in browser, ffmpeg-static in Node)
packages/cli/             Command-line wrapper — phase 5
```

See `openspec/changes/phase-1-conversion/` for the full proposal, specs,
design, and task breakdown driving this build.

## License

MIT — see [LICENSE](LICENSE). One dependency (ffmpeg, used by
`core-media`'s Node engine) is GPL-3.0 — see
[THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).
