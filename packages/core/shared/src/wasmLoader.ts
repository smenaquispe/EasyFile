import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

export const isNode =
  typeof process !== "undefined" && process.versions?.node !== undefined;

const require = createRequire(import.meta.url);

/**
 * Reads a WASM binary from disk in Node by resolving `specifier` (a package
 * subpath, e.g. "@jsquash/png/codec/pkg/squoosh_png_bg.wasm") via CommonJS
 * resolution. Needed because these codecs' default bootstrap does
 * `fetch(new URL(..., import.meta.url))`, which Node's fetch rejects for
 * file: URLs — and `import.meta.resolve` isn't implemented in Vitest's
 * module runner even though it runs in real Node, so this stays portable
 * across both.
 */
export async function loadNodeWasmBytes(specifier: string): Promise<ArrayBuffer> {
  const bytes = await readFile(require.resolve(specifier));
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

export async function loadNodeWasmModule(
  specifier: string,
): Promise<WebAssembly.Module> {
  return WebAssembly.compile(await loadNodeWasmBytes(specifier));
}
