"use client";

import { useMemo, useRef, useState } from "react";
import {
  detectFormat,
  isSupportedInputFormat,
  loadConverterFor,
  possibleOutputFormats,
} from "@/lib/formats";

type Status = "idle" | "converting" | "done" | "error";

export function Converter() {
  const [file, setFile] = useState<File | null>(null);
  const [inputFormat, setInputFormat] = useState<string | null>(null);
  const [outputFormat, setOutputFormat] = useState<string>("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const outputOptions = useMemo(
    () => (inputFormat ? possibleOutputFormats(inputFormat) : []),
    [inputFormat],
  );

  function reset() {
    setStatus("idle");
    setError(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
  }

  function acceptFile(selected: File) {
    reset();
    const format = detectFormat(selected);
    if (!format || !isSupportedInputFormat(format)) {
      setFile(null);
      setInputFormat(null);
      setError(
        `Unsupported file type${format ? ` ".${format}"` : ""}. Try an image (PNG/JPEG/WebP/AVIF) or document (PDF/DOCX/XLSX/CSV/ODS).`,
      );
      setStatus("error");
      return;
    }
    setFile(selected);
    setInputFormat(format);
    const options = possibleOutputFormats(format);
    setOutputFormat(options[0] ?? "");
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) acceptFile(dropped);
  }

  async function handleConvert() {
    if (!file || !inputFormat || !outputFormat) return;
    setStatus("converting");
    setError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const converter = await loadConverterFor(inputFormat, outputFormat);
      const result = await converter.convert(bytes, inputFormat, outputFormat);

      if (!result.success || !result.output) {
        setError(result.error ?? "Conversion failed for an unknown reason.");
        setStatus("error");
        return;
      }

      const blob = new Blob([result.output as BlobPart]);
      const url = URL.createObjectURL(blob);
      const baseName = file.name.replace(/\.[^.]+$/, "");
      setResultUrl(url);
      setResultName(`${baseName}.${result.outputFormat ?? outputFormat}`);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-foreground bg-black/5 dark:bg-white/10"
            : "border-black/15 dark:border-white/20"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (selected) acceptFile(selected);
          }}
        />
        {file ? (
          <p className="font-medium">{file.name}</p>
        ) : (
          <>
            <p className="font-medium">Drop a file here, or click to choose one</p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Images (PNG, JPEG, WebP, AVIF) or documents (PDF, DOCX, XLSX, CSV, ODS)
            </p>
          </>
        )}
      </div>

      {file && outputOptions.length > 0 && (
        <div className="flex items-center gap-3">
          <label htmlFor="output-format" className="text-sm font-medium">
            Convert to
          </label>
          <select
            id="output-format"
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value)}
            className="rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/20"
          >
            {outputOptions.map((format) => (
              <option key={format} value={format}>
                {format.toUpperCase()}
              </option>
            ))}
          </select>
          <button
            onClick={handleConvert}
            disabled={status === "converting"}
            className="ml-auto rounded-full bg-foreground px-5 py-1.5 text-sm font-medium text-background transition-opacity disabled:opacity-50"
          >
            {status === "converting" ? "Converting…" : "Convert"}
          </button>
        </div>
      )}

      {status === "error" && error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {status === "done" && resultUrl && (
        <a
          href={resultUrl}
          download={resultName}
          className="flex h-11 w-full items-center justify-center rounded-full border border-black/15 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
        >
          Download {resultName}
        </a>
      )}
    </div>
  );
}
