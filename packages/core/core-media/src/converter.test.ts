import { describe, expect, it } from "vitest";
import { mediaConverter } from "./converter.js";
import {
  makeSineWav,
  makeTestVideoMp4,
  probeDurationSeconds,
} from "./testFixtures.js";

describe("mediaConverter (Node engine)", () => {
  it("converts WAV to MP3", async () => {
    const wav = makeSineWav(1);

    const result = await mediaConverter.convert(wav, "wav", "mp3");

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("mp3");
    expect(result.output?.byteLength).toBeGreaterThan(0);
  }, 20000);

  it("converts WAV to OGG", async () => {
    const wav = makeSineWav(1);

    const result = await mediaConverter.convert(wav, "wav", "ogg");

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("ogg");
  }, 20000);

  it("converts MP4 to WebM preserving duration (A/V sync proxy)", async () => {
    const mp4 = await makeTestVideoMp4(1);
    const inputDuration = await probeDurationSeconds(mp4);

    const result = await mediaConverter.convert(mp4, "mp4", "webm");

    expect(result.success).toBe(true);
    expect(result.outputFormat).toBe("webm");
    const outputDuration = await probeDurationSeconds(result.output!);
    expect(outputDuration).toBeCloseTo(inputDuration, 1);
  }, 30000);

  it("rejects unreadable/corrupted input with a descriptive error", async () => {
    const garbage = new Uint8Array([1, 2, 3, 4, 5]);

    const result = await mediaConverter.convert(garbage, "mp4", "webm");

    expect(result.success).toBe(false);
    expect(result.output).toBeUndefined();
    expect(result.error).toBeTruthy();
  }, 20000);

  it("rejects cross-category conversion (video input, audio output)", async () => {
    const mp4 = await makeTestVideoMp4(1);

    const result = await mediaConverter.convert(mp4, "mp4", "mp3");

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/video\/audio/);
  }, 20000);
});

describe("module import does not eagerly load the browser engine", () => {
  it("importing the package doesn't construct the (Node-stubbed) FFmpeg instance", async () => {
    // @ffmpeg/ffmpeg resolves to a Node stub whose constructor throws — if
    // the browser engine were loaded eagerly at import time (instead of on
    // first convert() call in a browser), this import itself would throw.
    await expect(import("./index.js")).resolves.toBeDefined();
  });
});
