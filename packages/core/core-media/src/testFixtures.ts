import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";

const execFileAsync = promisify(execFile);

/** A short synthetic PCM WAV, built by hand (RIFF/fmt/data), no ffmpeg needed. */
export function makeSineWav(seconds: number, sampleRate = 8000): Uint8Array {
  const numSamples = Math.round(seconds * sampleRate);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.round(Math.sin(2 * Math.PI * 440 * t) * 10000);
    buf.writeInt16LE(sample, 44 + i * 2);
  }
  return new Uint8Array(buf);
}

/**
 * A short synthetic MP4 (test-pattern video + sine audio), generated via
 * ffmpeg's own `lavfi` synthetic sources — legitimate use of the binary
 * under test to build a fixture, not testing ffmpeg by calling ffmpeg.
 */
export async function makeTestVideoMp4(seconds: number): Promise<Uint8Array> {
  const dir = await mkdtemp(join(tmpdir(), "easyfile-fixture-"));
  const outPath = join(dir, "fixture.mp4");
  try {
    await execFileAsync(ffmpegPath as string, [
      "-y",
      "-f", "lavfi",
      "-i", `testsrc=duration=${seconds}:size=64x64:rate=10`,
      "-f", "lavfi",
      "-i", `sine=duration=${seconds}`,
      "-c:v", "libx264",
      "-c:a", "aac",
      "-shortest",
      outPath,
    ]);
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Parses ffmpeg's stderr "Duration: HH:MM:SS.cs" line for a probe-free duration check. */
export async function probeDurationSeconds(bytes: Uint8Array): Promise<number> {
  const dir = await mkdtemp(join(tmpdir(), "easyfile-probe-"));
  const path = join(dir, "probe.bin");
  try {
    await (await import("node:fs/promises")).writeFile(path, bytes);
    let stderr = "";
    try {
      await execFileAsync(ffmpegPath as string, ["-i", path]);
    } catch (err) {
      stderr = (err as { stderr?: string }).stderr ?? "";
    }
    const match = /Duration:\s*(\d+):(\d+):(\d+)\.(\d+)/.exec(stderr);
    if (!match) throw new Error(`Could not parse duration from ffmpeg output: ${stderr}`);
    const [, h, m, s, cs] = match.map(Number);
    return h! * 3600 + m! * 60 + s! + cs! / 100;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
