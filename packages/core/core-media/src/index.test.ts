import { formatRegistry } from "@easyfile/shared";
import { describe, expect, it } from "vitest";

describe("core-media registration", () => {
  it("registers itself with the shared formatRegistry on import", async () => {
    await import("./index.js");

    const load = formatRegistry.resolve("mp3", "ogg");
    const converter = await load();

    expect(converter.supportedInputFormats).toContain("mp3");
    expect(converter.supportedOutputFormats("mp3")).toContain("ogg");
  });
});
