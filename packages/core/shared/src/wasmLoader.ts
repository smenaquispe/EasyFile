import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

let requireFn: NodeJS.Require | undefined;

/**
 * Reads a WASM binary from disk in Node by resolving `specifier` (a package
 * subpath, e.g. "@jsquash/png/codec/pkg/squoosh_png_bg.wasm") via CommonJS
 * resolution. Needed because these codecs' default bootstrap does
 * `fetch(new URL(..., import.meta.url))`, which Node's fetch rejects for
 * file: URLs — and `import.meta.resolve` isn't implemented in Vitest's
 * module runner even though it runs in real Node, so this stays portable
 * across both.
 *
 * Deliberately NOT re-exported from the package's main index/barrel (see
 * package.json's "./wasmLoader" subpath export) — only import this from a
 * file that is itself Node-only (e.g. core-image's nodeCodecs.ts). Its
 * `import.meta`/`node:*` usage is invalid syntax in the CommonJS output
 * some bundlers use for SSR chunks; keeping this out of the main barrel
 * means importing `@easyfile/shared` for `formatRegistry`/`isNode` never
 * pulls this file into evaluation at all, in any environment.
 */
export async function loadNodeWasmBytes(specifier: string): Promise<ArrayBuffer> {
  requireFn ??= createRequire(import.meta.url);
  const bytes = await readFile(requireFn.resolve(specifier));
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
