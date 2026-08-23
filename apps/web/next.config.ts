import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship raw TypeScript (no build step) — Next.js only
  // transpiles node_modules code that's explicitly listed here.
  transpilePackages: ["@easyfile/shared", "@easyfile/core-image", "@easyfile/core-document"],
  webpack: (config, { isServer, webpack }) => {
    // Workspace packages import their own siblings as "./x.js" (the
    // standard TS-ESM convention) while the file on disk is "./x.ts".
    // tsc/Vitest resolve that natively; webpack needs to be told to try
    // .ts/.tsx when a .js specifier doesn't literally exist.
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
    };
    // core-image/core-document statically import their Node-only WASM
    // bootstrap (fs/module) guarded by a runtime `isNode` check, not a
    // build-time one — the client bundle still needs to *resolve* those
    // imports even though the guarded code never runs in the browser.
    if (!isServer) {
      // webpack dispatches the "node:" URI scheme BEFORE normal specifier
      // resolution — resolve.fallback alone never gets a chance to run for
      // "node:fs/promises", only for the unprefixed "fs/promises". Strip
      // the prefix first, then fallback to an empty stub applies.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          /^node:/,
          (resource: { request: string }) => {
            resource.request = resource.request.replace(/^node:/, "");
          },
        ),
      );
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        "fs/promises": false,
        module: false,
      };
    }
    return config;
  },
};

export default nextConfig;
