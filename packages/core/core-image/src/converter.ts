import type { ConversionResult, Converter } from "@easyfile/shared";
import decodePng from "@jsquash/png/decode.js";
import encodePng from "@jsquash/png/encode.js";
import decodeJpeg from "@jsquash/jpeg/decode.js";
import encodeJpeg from "@jsquash/jpeg/encode.js";
import decodeWebp from "@jsquash/webp/decode.js";
import encodeWebp from "@jsquash/webp/encode.js";
import decodeAvif from "@jsquash/avif/decode.js";
import encodeAvif from "@jsquash/avif/encode.js";
import resizeImage from "@jsquash/resize";
import { ensureNodeCodecsReady, isNode } from "./nodeCodecs.js";

export const SUPPORTED_FORMATS = ["png", "jpeg", "webp", "avif"] as const;
export type ImageFormat = (typeof SUPPORTED_FORMATS)[number];

export interface ImageConvertOptions {
  width?: number;
  height?: number;
  scale?: number;
}

function isImageFormat(value: string): value is ImageFormat {
  return (SUPPORTED_FORMATS as readonly string[]).includes(value);
}

// The upstream .d.ts types declare `ArrayBuffer`; the JS implementations
// accept any BufferSource and just re-wrap it (`new Uint8Array(data)`).
// They also type their resolved value as possibly `null` on decode failure,
// even though in practice they throw first — the union keeps us honest.
const decoders: Record<
  ImageFormat,
  (bytes: ArrayBuffer) => Promise<ImageData | null>
> = {
  png: decodePng,
  jpeg: decodeJpeg,
  webp: decodeWebp,
  avif: decodeAvif,
};

const encoders: Record<ImageFormat, (data: ImageData) => Promise<ArrayBuffer>> = {
  png: encodePng,
  jpeg: encodeJpeg,
  webp: encodeWebp,
  avif: encodeAvif,
};

function resolveResizeTarget(
  current: { width: number; height: number },
  options: ImageConvertOptions,
): { width: number; height: number } | undefined {
  if (options.width && options.height) {
    return { width: options.width, height: options.height };
  }
  if (options.width) {
    const height = Math.round(
      options.width * (current.height / current.width),
    );
    return { width: options.width, height };
  }
  if (options.height) {
    const width = Math.round(
      options.height * (current.width / current.height),
    );
    return { width, height: options.height };
  }
  if (options.scale) {
    return {
      width: Math.round(current.width * options.scale),
      height: Math.round(current.height * options.scale),
    };
  }
  return undefined;
}

export const imageConverter: Converter = {
  supportedInputFormats: [...SUPPORTED_FORMATS],

  supportedOutputFormats(inputFormat) {
    return isImageFormat(inputFormat) ? [...SUPPORTED_FORMATS] : [];
  },

  async convert(
    input,
    inputFormat,
    outputFormat,
    options = {},
  ): Promise<ConversionResult> {
    if (!isImageFormat(inputFormat) || !isImageFormat(outputFormat)) {
      return {
        success: false,
        error: `Unsupported format pair: "${inputFormat}" -> "${outputFormat}"`,
      };
    }

    if (isNode) {
      await ensureNodeCodecsReady();
    }

    let imageData: ImageData;
    try {
      const decoded = await decoders[inputFormat](input.buffer as ArrayBuffer);
      if (!decoded) {
        throw new Error("decoder returned no image data");
      }
      imageData = decoded;
    } catch (err) {
      return {
        success: false,
        error: `Failed to decode ${inputFormat} input: ${(err as Error).message}`,
      };
    }

    const target = resolveResizeTarget(imageData, options as ImageConvertOptions);
    if (target) {
      imageData = await resizeImage(imageData, target);
    }

    try {
      const output = await encoders[outputFormat](imageData);
      return {
        success: true,
        output: new Uint8Array(output),
        outputFormat,
      };
    } catch (err) {
      return {
        success: false,
        error: `Failed to encode ${outputFormat} output: ${(err as Error).message}`,
      };
    }
  },
};
