import { formatRegistry } from "@easyfile/shared";
import { mediaConverter, SUPPORTED_FORMATS } from "./converter.js";

export { mediaConverter, SUPPORTED_FORMATS } from "./converter.js";
export type { MediaConvertOptions, MediaFormat } from "./converter.js";
export type { BrowserFfmpegConfig } from "./browserEngine.js";

formatRegistry.register({
  id: "core-media",
  inputFormats: [...SUPPORTED_FORMATS],
  outputFormats: [...SUPPORTED_FORMATS],
  load: async () => mediaConverter,
});
