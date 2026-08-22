import type { ConversionResult, Converter } from "@easyfile/shared";
import { isNode } from "@easyfile/shared";
import { runFfmpegNode } from "./nodeEngine.js";
import { runFfmpegBrowser, type BrowserFfmpegConfig } from "./browserEngine.js";

const VIDEO_FORMATS = ["mp4", "webm"] as const;
const AUDIO_FORMATS = ["mp3", "wav", "ogg"] as const;
export const SUPPORTED_FORMATS = [...VIDEO_FORMATS, ...AUDIO_FORMATS] as const;
export type MediaFormat = (typeof SUPPORTED_FORMATS)[number];

function isVideoFormat(value: string): value is (typeof VIDEO_FORMATS)[number] {
  return (VIDEO_FORMATS as readonly string[]).includes(value);
}
function isAudioFormat(value: string): value is (typeof AUDIO_FORMATS)[number] {
  return (AUDIO_FORMATS as readonly string[]).includes(value);
}
function isMediaFormat(value: string): value is MediaFormat {
  return (SUPPORTED_FORMATS as readonly string[]).includes(value);
}

/** ffmpeg codec args per output format — codecs confirmed present in the
 *  ffmpeg-static Node build (see nodeEngine); the standard @ffmpeg/core
 *  browser build bundles the same common encoders (the flagship ffmpeg.wasm
 *  demo use case), not independently re-verified here. */
function codecArgsFor(outputFormat: MediaFormat): string[] {
  switch (outputFormat) {
    case "mp4":
      return ["-c:v", "libx264", "-c:a", "aac"];
    case "webm":
      return ["-c:v", "libvpx-vp9", "-c:a", "libopus"];
    case "mp3":
      return ["-codec:a", "libmp3lame"];
    case "ogg":
      return ["-c:a", "libvorbis"];
    case "wav":
      return [];
  }
}

export interface MediaConvertOptions {
  onProgress?: (ratio: number) => void;
  /** Required in the browser (see BrowserFfmpegConfig); unused in Node. */
  browserConfig?: BrowserFfmpegConfig;
}

export const mediaConverter: Converter = {
  supportedInputFormats: [...SUPPORTED_FORMATS],

  supportedOutputFormats(inputFormat) {
    if (isVideoFormat(inputFormat)) {
      return VIDEO_FORMATS.filter((f) => f !== inputFormat);
    }
    if (isAudioFormat(inputFormat)) {
      return AUDIO_FORMATS.filter((f) => f !== inputFormat);
    }
    return [];
  },

  async convert(
    input,
    inputFormat,
    outputFormat,
    options = {},
  ): Promise<ConversionResult> {
    if (!isMediaFormat(inputFormat) || !isMediaFormat(outputFormat)) {
      return {
        success: false,
        error: `Unsupported format pair: "${inputFormat}" -> "${outputFormat}"`,
      };
    }
    const sameCategory =
      (isVideoFormat(inputFormat) && isVideoFormat(outputFormat)) ||
      (isAudioFormat(inputFormat) && isAudioFormat(outputFormat));
    if (!sameCategory) {
      return {
        success: false,
        error: `Cannot convert across video/audio categories: "${inputFormat}" -> "${outputFormat}"`,
      };
    }

    const { onProgress, browserConfig } = options as MediaConvertOptions;
    const codecArgs = codecArgsFor(outputFormat);

    try {
      const output = isNode
        ? await runFfmpegNode(input, inputFormat, outputFormat, codecArgs)
        : await (async () => {
            if (!browserConfig) {
              throw new Error(
                "browserConfig (coreURL/wasmURL) is required to run ffmpeg.wasm outside Node",
              );
            }
            return runFfmpegBrowser(
              browserConfig,
              input,
              `input.${inputFormat}`,
              `output.${outputFormat}`,
              codecArgs,
              onProgress,
            );
          })();

      return { success: true, output, outputFormat };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  },
};
