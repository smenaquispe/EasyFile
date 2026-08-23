import { Converter } from "@/components/converter";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 bg-zinc-50 px-6 py-24 dark:bg-black">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">EasyFile</h1>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          Convert files entirely on your device. Nothing is uploaded —
          conversion runs in your browser.
        </p>
      </div>
      <Converter />
    </div>
  );
}
