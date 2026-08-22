import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // NOTE: entries are added as each package/app is created in later phases —
    // vitest errors on a project path that doesn't exist yet.
    projects: ["packages/core/*"],
  },
});
