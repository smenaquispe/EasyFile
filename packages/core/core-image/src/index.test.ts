import { formatRegistry } from "@easyfile/shared";
import { describe, expect, it } from "vitest";

describe("core-image registration", () => {
  it("registers itself with the shared formatRegistry on import", async () => {
    await import("./index.js");

    const load = formatRegistry.resolve("png", "webp");
    const converter = await load();

    expect(converter.supportedInputFormats).toContain("png");
    expect(converter.supportedOutputFormats("png")).toContain("webp");
  });
});
