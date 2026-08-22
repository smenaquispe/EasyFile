import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { simd } from "wasm-feature-detect";

const require = createRequire(import.meta.url);

import { init as initPngDecode } from "@jsquash/png/decode.js";
import { init as initPngEncode } from "@jsquash/png/encode.js";
import { init as initJpegDecode } from "@jsquash/jpeg/decode.js";
import { init as initJpegEncode } from "@jsquash/jpeg/encode.js";
import { init as initWebpDecode } from "@jsquash/webp/decode.js";
import { init as initWebpEncode } from "@jsquash/webp/encode.js";
import { init as initAvifDecode } from "@jsquash/avif/decode.js";
import { init as initAvifEncode } from "@jsquash/avif/encode.js";
import { initResize } from "@jsquash/resize";

// Cast to plain ArrayBuffer: Node's Buffer is typed as Uint8Array<ArrayBufferLike>
// (ArrayBuffer | SharedArrayBuffer), stricter than the BufferSource these
// codecs' .d.ts files declare — readFile never actually returns a
// SharedArrayBuffer-backed view.
async function wasmBytes(specifier: string): Promise<ArrayBuffer> {
  // require.resolve (via createRequire) instead of import.meta.resolve:
  // the latter isn't implemented in Vitest's module runner even though it
  // runs in real Node — this stays portable across both.
  const bytes = await readFile(require.resolve(specifier));
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

async function wasmModule(specifier: string): Promise<WebAssembly.Module> {
  return WebAssembly.compile(await wasmBytes(specifier));
}

let ready: Promise<void> | undefined;

/**
 * jSquash's default WASM bootstrap does `fetch(new URL(..., import.meta.url))`,
 * which Node's fetch rejects for file: URLs ("not implemented... yet...").
 * This loads every codec's WASM binary from disk instead. It's the only
 * Node-specific code in this package — decode/encode logic itself is
 * identical to the browser, where the default bootstrap works unmodified.
 */
export function ensureNodeCodecsReady(): Promise<void> {
  ready ??= (async () => {
    const webpEncSpecifier = (await simd())
      ? "@jsquash/webp/codec/enc/webp_enc_simd.wasm"
      : "@jsquash/webp/codec/enc/webp_enc.wasm";

    await Promise.all([
      initPngDecode(
        await wasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      ),
      initPngEncode(
        await wasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      ),
      initJpegDecode(
        await wasmModule("@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm"),
      ),
      initJpegEncode(
        await wasmModule("@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm"),
      ),
      initWebpDecode(await wasmModule("@jsquash/webp/codec/dec/webp_dec.wasm")),
      initWebpEncode(await wasmModule(webpEncSpecifier)),
      initAvifDecode(await wasmModule("@jsquash/avif/codec/dec/avif_dec.wasm")),
      initAvifEncode(await wasmModule("@jsquash/avif/codec/enc/avif_enc.wasm")),
      initResize(
        await wasmBytes(
          "@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm",
        ),
      ),
    ]);
  })();
  return ready;
}

export const isNode =
  typeof process !== "undefined" && process.versions?.node !== undefined;
