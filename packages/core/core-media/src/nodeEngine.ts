import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";

const execFileAsync = promisify(execFile);

/**
 * Node-side engine: the official @ffmpeg/ffmpeg (WASM) package refuses to
 * run in Node at all — its package.json "exports" map routes Node imports
 * to a stub that throws "ffmpeg.wasm does not support nodejs". Confirmed
 * hands-on; this isn't a bug to work around, it's the maintainers'
 * deliberate choice (their own guidance: use a native binary outside the
 * browser). ffmpeg-static bundles a prebuilt, GPL-3.0-licensed ffmpeg
 * binary per platform — see /THIRD-PARTY-LICENSES.md — invoked here via
 * child_process (a separate process, not linked into this code).
 */
export async function runFfmpegNode(
  input: Uint8Array,
  inputExt: string,
  outputExt: string,
  codecArgs: string[],
): Promise<Uint8Array> {
  if (!ffmpegPath) {
    throw new Error(
      "ffmpeg-static did not resolve a binary for this platform/architecture",
    );
  }

  const dir = await mkdtemp(join(tmpdir(), "easyfile-ffmpeg-"));
  const inPath = join(dir, `input.${inputExt}`);
  const outPath = join(dir, `output.${outputExt}`);

  try {
    await writeFile(inPath, input);
    try {
      await execFileAsync(ffmpegPath as string, [
        "-y",
        "-i",
        inPath,
        ...codecArgs,
        outPath,
      ]);
    } catch (err) {
      const stderr = (err as { stderr?: string }).stderr ?? (err as Error).message;
      throw new Error(`ffmpeg failed: ${stderr.trim().split("\n").at(-1)}`);
    }
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
