import { FFmpeg } from "@ffmpeg/ffmpeg";

export interface BrowserFfmpegConfig {
  /** URL to ffmpeg-core.js, typically produced with @ffmpeg/util's toBlobURL. */
  coreURL: string;
  /** URL to ffmpeg-core.wasm, same-origin (blob URL) requirement applies. */
  wasmURL: string;
  classWorkerURL?: string;
}

let loaded: Promise<FFmpeg> | undefined;

/**
 * Browser-side engine, loaded on demand — never at module import time —
 * so the ~30MB ffmpeg-core WASM is only fetched once the caller actually
 * starts an audio/video conversion. `config` must point at assets the
 * consuming app serves itself (e.g. apps/web copies @ffmpeg/core's dist
 * files into its public/ directory); this package does not assume a CDN.
 *
 * Not runtime-testable in this Node-only workspace (Vitest resolves
 * @ffmpeg/ffmpeg through its Node stub, which throws on `new FFmpeg()`)
 * — written to the package's documented API/types, verify in a browser
 * smoke test once apps/web exists (PR 6).
 */
function ensureBrowserFfmpegLoaded(config: BrowserFfmpegConfig): Promise<FFmpeg> {
  loaded ??= (async () => {
    const instance = new FFmpeg();
    await instance.load(config);
    return instance;
  })();
  return loaded;
}

export async function runFfmpegBrowser(
  config: BrowserFfmpegConfig,
  input: Uint8Array,
  inputName: string,
  outputName: string,
  codecArgs: string[],
  onProgress?: (ratio: number) => void,
): Promise<Uint8Array> {
  const instance = await ensureBrowserFfmpegLoaded(config);

  const progressHandler = onProgress
    ? ({ progress }: { progress: number }) => onProgress(progress)
    : undefined;
  if (progressHandler) {
    instance.on("progress", progressHandler);
  }

  try {
    await instance.writeFile(inputName, input);
    await instance.exec(["-i", inputName, ...codecArgs, outputName]);
    const data = await instance.readFile(outputName);
    return data as Uint8Array;
  } finally {
    if (progressHandler) {
      instance.off("progress", progressHandler);
    }
    await instance.deleteFile(inputName).catch(() => {});
    await instance.deleteFile(outputName).catch(() => {});
  }
}
