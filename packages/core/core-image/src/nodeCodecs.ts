import { loadNodeWasmBytes, loadNodeWasmModule } from "@easyfile/shared/wasmLoader";
import { simd } from "wasm-feature-detect";

import { init as initPngDecode } from "@jsquash/png/decode.js";
import { init as initPngEncode } from "@jsquash/png/encode.js";
import { init as initJpegDecode } from "@jsquash/jpeg/decode.js";
import { init as initJpegEncode } from "@jsquash/jpeg/encode.js";
import { init as initWebpDecode } from "@jsquash/webp/decode.js";
import { init as initWebpEncode } from "@jsquash/webp/encode.js";
import { init as initAvifDecode } from "@jsquash/avif/decode.js";
import { init as initAvifEncode } from "@jsquash/avif/encode.js";
import { initResize } from "@jsquash/resize";

let ready: Promise<void> | undefined;

/**
 * jSquash's default WASM bootstrap does `fetch(new URL(..., import.meta.url))`,
 * which Node's fetch rejects for file: URLs ("not implemented... yet...").
 * This loads every codec's WASM binary from disk instead (see
 * @easyfile/shared's wasmLoader). It's the only Node-specific code in this
 * package — decode/encode logic itself is identical to the browser, where
 * the default bootstrap works unmodified.
 */
export function ensureNodeCodecsReady(): Promise<void> {
  ready ??= (async () => {
    const webpEncSpecifier = (await simd())
      ? "@jsquash/webp/codec/enc/webp_enc_simd.wasm"
      : "@jsquash/webp/codec/enc/webp_enc.wasm";

    await Promise.all([
      initPngDecode(
        await loadNodeWasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      ),
      initPngEncode(
        await loadNodeWasmBytes("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      ),
      initJpegDecode(
        await loadNodeWasmModule("@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm"),
      ),
      initJpegEncode(
        await loadNodeWasmModule("@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm"),
      ),
      initWebpDecode(
        await loadNodeWasmModule("@jsquash/webp/codec/dec/webp_dec.wasm"),
      ),
      initWebpEncode(await loadNodeWasmModule(webpEncSpecifier)),
      initAvifDecode(
        await loadNodeWasmModule("@jsquash/avif/codec/dec/avif_dec.wasm"),
      ),
      initAvifEncode(
        await loadNodeWasmModule("@jsquash/avif/codec/enc/avif_enc.wasm"),
      ),
      initResize(
        await loadNodeWasmBytes(
          "@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm",
        ),
      ),
    ]);
  })();
  return ready;
}

export { isNode } from "@easyfile/shared";
