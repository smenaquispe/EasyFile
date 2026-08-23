/**
 * Zero-dependency environment check — safe to import from anywhere,
 * including a browser bundle. Kept in its own file, separate from
 * wasmLoader.ts's actual Node built-in imports, specifically so it can
 * stay in the package's main barrel without dragging `node:fs`/`node:module`
 * into every consumer's module graph (see wasmLoader.ts's doc comment).
 */
export const isNode =
  typeof process !== "undefined" && process.versions?.node !== undefined;
