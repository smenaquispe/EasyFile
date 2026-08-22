export interface ConversionResult {
  success: boolean;
  output?: Uint8Array;
  outputFormat?: string;
  error?: string;
}

export interface Converter {
  supportedInputFormats: string[];
  supportedOutputFormats(inputFormat: string): string[];
  convert(
    input: Uint8Array,
    inputFormat: string,
    outputFormat: string,
    options?: Record<string, unknown>,
  ): Promise<ConversionResult>;
}

export type ConverterLoader = () => Promise<Converter>;

export interface ConverterRegistration {
  id: string;
  inputFormats: string[];
  outputFormats: string[];
  load: ConverterLoader;
}
