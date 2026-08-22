import { describe, expect, it } from "vitest";
import { FormatRegistry } from "./formatRegistry.js";
import type { Converter } from "./types.js";

describe("FormatRegistry", () => {
  it("throws a clear error when no converter is registered for a format pair", () => {
    const registry = new FormatRegistry();

    expect(() => registry.resolve("png", "mp4")).toThrow(
      'No converter registered for "png" -> "mp4"',
    );
  });

  it("resolves the loader for a registered format pair", async () => {
    const registry = new FormatRegistry();
    const converter: Converter = {
      supportedInputFormats: ["png"],
      supportedOutputFormats: () => ["webp"],
      convert: async () => ({ success: true }),
    };
    const load = async () => converter;

    registry.register({
      id: "test-image",
      inputFormats: ["png"],
      outputFormats: ["webp"],
      load,
    });

    expect(registry.resolve("png", "webp")).toBe(load);
  });

  it("lists supported output formats for a given input format", () => {
    const registry = new FormatRegistry();
    registry.register({
      id: "test-image",
      inputFormats: ["png"],
      outputFormats: ["webp", "jpeg"],
      load: async () => {
        throw new Error("not needed for this test");
      },
    });

    expect(registry.supportedOutputFormats("png")).toEqual(["webp", "jpeg"]);
    expect(registry.supportedOutputFormats("mp4")).toEqual([]);
  });
});
