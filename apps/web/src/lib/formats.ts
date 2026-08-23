import { formatRegistry, type Converter } from "@easyfile/shared";

interface FormatFamily {
  id: string;
  formats: readonly string[];
  /** Dynamic import — not called until the user actually converts, so the
   *  format's WASM/JS payload is never fetched just to populate the UI.
   *  Importing it registers the family with formatRegistry as a side effect. */
  load: () => Promise<unknown>;
}

// core-media (ffmpeg.wasm) intentionally omitted: it needs its own
// coreURL/wasmURL asset serving wired up (see design.md's browser
// bootstrap notes) that this first pass of the web app doesn't set up yet.
const FORMAT_FAMILIES: FormatFamily[] = [
  {
    id: "core-image",
    formats: ["png", "jpeg", "webp", "avif"],
    load: () => import("@easyfile/core-image"),
  },
  {
    id: "core-document",
    formats: ["pdf", "png", "docx", "xlsx", "csv", "ods"],
    load: () => import("@easyfile/core-document"),
  },
];

export function detectFormat(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext ?? null;
}

export function isSupportedInputFormat(format: string): boolean {
  return FORMAT_FAMILIES.some((f) => f.formats.includes(format));
}

/** All formats any registered family can produce for a given input format —
 *  a lightweight, static lookup that never imports converter code. */
export function possibleOutputFormats(inputFormat: string): string[] {
  const family = FORMAT_FAMILIES.find((f) => f.formats.includes(inputFormat));
  if (!family) return [];
  return family.formats.filter((f) => f !== inputFormat);
}

/** Loads the package covering `inputFormat` — the point where the real,
 *  potentially large payload is fetched — then resolves the converter for
 *  the specific input/output pair through the shared formatRegistry, the
 *  same lookup the CLI and any future agent-facing surface use. */
export async function loadConverterFor(
  inputFormat: string,
  outputFormat: string,
): Promise<Converter> {
  const family = FORMAT_FAMILIES.find((f) => f.formats.includes(inputFormat));
  if (!family) {
    throw new Error(`No converter registered for input format "${inputFormat}"`);
  }
  await family.load();
  const load = formatRegistry.resolve(inputFormat, outputFormat);
  return load();
}
