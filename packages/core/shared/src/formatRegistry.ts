import type { ConverterLoader, ConverterRegistration } from "./types.js";

export class FormatRegistry {
  private registrations: ConverterRegistration[] = [];

  register(registration: ConverterRegistration): void {
    this.registrations.push(registration);
  }

  resolve(inputFormat: string, outputFormat: string): ConverterLoader {
    const match = this.registrations.find(
      (r) =>
        r.inputFormats.includes(inputFormat) &&
        r.outputFormats.includes(outputFormat),
    );
    if (!match) {
      throw new Error(
        `No converter registered for "${inputFormat}" -> "${outputFormat}"`,
      );
    }
    return match.load;
  }

  supportedOutputFormats(inputFormat: string): string[] {
    return [
      ...new Set(
        this.registrations
          .filter((r) => r.inputFormats.includes(inputFormat))
          .flatMap((r) => r.outputFormats),
      ),
    ];
  }
}

export const formatRegistry = new FormatRegistry();
