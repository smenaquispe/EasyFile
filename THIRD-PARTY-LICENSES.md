# Third-Party Licenses

EasyFile itself is MIT-licensed (see [LICENSE](LICENSE)). Most of its
conversion engines are WASM codecs under permissive licenses (MIT/Apache-2.0/
BSD) and need no special mention beyond their own npm `license` field.

One dependency is not permissive and is called out here explicitly.

## ffmpeg (via `ffmpeg-static`, used by `packages/core/core-media` in Node)

`packages/core/core-media`'s Node engine (`nodeEngine.ts`) invokes a
prebuilt `ffmpeg` binary, downloaded per-platform by the `ffmpeg-static`
npm package at install time. That binary is licensed **GPL-3.0-or-later**
(built with `--enable-gpl --enable-version3`, including GPL-only components
such as `libx264`).

- **How it's used**: as a separate child process (`node:child_process`),
  never linked into EasyFile's own code. This is the standard, widely-used
  pattern for MIT/Apache-licensed Node tools that shell out to ffmpeg (the
  same approach `fluent-ffmpeg` and many others use).
- **What this means for you**: EasyFile's own source stays MIT. The bundled
  `ffmpeg` binary itself remains under its own GPL-3.0 terms — if you
  redistribute EasyFile's CLI (which bundles this binary via its
  `ffmpeg-static` dependency), you are redistributing a GPL-3.0 binary
  alongside it and should comply with GPL-3.0's terms for that binary
  specifically (e.g. corresponding source availability, which
  `ffmpeg-static`'s own build already documents).
- **Browser**: the web app instead loads `@ffmpeg/core` (WASM), which is
  LGPL-2.1 — see [ffmpeg.wasm's own licensing notes](https://github.com/ffmpegwasm/ffmpeg.wasm)
  for that build's terms, which differ from the Node binary's.

If this licensing footprint is a problem for a given distribution channel,
the affected surface is isolated to `packages/core/core-media`'s Node
engine — it does not affect `core-image`, `core-document`, or the browser
build.
