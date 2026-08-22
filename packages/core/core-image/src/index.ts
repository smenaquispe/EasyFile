import { formatRegistry } from "@easyfile/shared";
import { imageConverter, SUPPORTED_FORMATS } from "./converter.js";

export { imageConverter, SUPPORTED_FORMATS } from "./converter.js";
export type { ImageConvertOptions, ImageFormat } from "./converter.js";

formatRegistry.register({
  id: "core-image",
  inputFormats: [...SUPPORTED_FORMATS],
  outputFormats: [...SUPPORTED_FORMATS],
  load: async () => imageConverter,
});
