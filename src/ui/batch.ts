export type BatchEntry<T, E> =
  | { file: File; status: "done"; value: T }
  | { file: File; status: "error"; error: E }
  | { file: File; status: "skipped" };

/** Convert one source at a time. An individual failure must not abort the queue. */
export async function runBatch<T, E>(
  files: readonly File[], signal: AbortSignal,
  convert: (file: File, index: number) => Promise<T>,
  classify: (error: unknown) => E,
): Promise<BatchEntry<T, E>[]> {
  const entries: BatchEntry<T, E>[] = [];
  for (const [index, file] of files.entries()) {
    if (signal.aborted) {
      entries.push({ file, status: "skipped" });
      continue;
    }
    try {
      const value = await convert(file, index);
      entries.push(signal.aborted ? { file, status: "skipped" } : { file, status: "done", value });
    } catch (error) {
      entries.push(signal.aborted ? { file, status: "skipped" } : { file, status: "error", error: classify(error) });
    }
  }
  return entries;
}

export function uniqueBatchName(filename: string, used: Set<string>): string {
  let safe = filename.normalize("NFC").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(safe)) safe = "_" + safe;
  const dot = safe.lastIndexOf(".");
  const stem = dot > 0 ? safe.slice(0, dot) : safe;
  const ext = dot > 0 ? safe.slice(dot) : "";
  let name = safe;
  let i = 2;
  while (used.has(name.toLowerCase())) name = stem + " (" + i++ + ")" + ext;
  used.add(name.toLowerCase());
  return name;
}

type ArchiveEntry = { name: string; blob: Blob };

export const BATCH_ARCHIVE_NAME = "reflowpdf-batch.zip";

interface ArchiveFileHandle {
  createWritable(): Promise<WritableStream<Uint8Array>>;
}
type ArchivePicker = (options: {
  suggestedName: string;
  types: { accept: Record<string, string[]> }[];
}) => Promise<ArchiveFileHandle>;

export function getArchivePicker(): ArchivePicker | undefined {
  if (typeof window === "undefined" || !window.isSecureContext || window.top !== window) return undefined;
  const picker = (window as Window & { showSaveFilePicker?: ArchivePicker }).showSaveFilePicker;
  return typeof picker === "function" ? picker.bind(window) : undefined;
}

/** Write a single archive, allowing ZIP64 when the result needs it. */
export async function writeBatchArchive(
  outputs: readonly ArchiveEntry[], writable: WritableStream<Uint8Array>, signal: AbortSignal,
): Promise<void> {
  try {
    signal.throwIfAborted();
    const { BlobReader, ZipWriter } = await import("@zip.js/zip.js/lib/zip-core-native.js");
    const zip = new ZipWriter(writable, { level: 0, useWebWorkers: false, bufferedWrite: false });
    for (const { name, blob } of outputs) {
      signal.throwIfAborted();
      await zip.add(name, new BlobReader(blob), { signal });
    }
    signal.throwIfAborted();
    // Commit the destination only after the archive directory was written.
    await zip.close(undefined, { preventClose: true });
    signal.throwIfAborted();
    await writable.close();
  } catch (error) {
    await writable.abort(error).catch(() => {});
    throw error;
  }
}

export async function batchArchive(outputs: readonly ArchiveEntry[], signal: AbortSignal): Promise<Blob> {
  const chunks: Blob[] = [];
  const writable = new WritableStream<Uint8Array>({
    write: chunk => { chunks.push(new Blob([chunk as BlobPart])); },
  });
  await writeBatchArchive(outputs, writable, signal);
  return new Blob(chunks, { type: "application/zip" });
}
