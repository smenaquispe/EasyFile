import { formatRegistry } from "@easyfile/shared";
import { describe, expect, it } from "vitest";

describe("core-document registration", () => {
  it("registers itself with the shared formatRegistry on import", async () => {
    await import("./index.js");

    const load = formatRegistry.resolve("pdf", "png");
    const converter = await load();

    expect(converter.supportedInputFormats).toContain("pdf");
    expect(converter.supportedOutputFormats("pdf")).toContain("png");
  });
});
