# EasyFile

Open-source, local-first file conversion. Every conversion runs on your own
device — browser or CLI — no file is ever uploaded to a server. Usable as a
web app, a CLI, a library, or a tool for AI agents.

## Structure

```
apps/web/          Next.js web app (Vercel)
packages/core/      Conversion engine (WASM-based), one sub-package per format family
  ├── shared/        Converter interface, format registry
  ├── image/         PNG/JPEG/WebP/AVIF (phase 2)
  ├── document/       PDF, DOCX, spreadsheets (phase 3)
  └── media/          Audio/video via ffmpeg.wasm (phase 4)
packages/cli/       Command-line wrapper (phase 5)
```

See `openspec/changes/phase-1-conversion/` for the full proposal, specs,
design, and task breakdown driving this build.

## License

MIT — see [LICENSE](LICENSE).
