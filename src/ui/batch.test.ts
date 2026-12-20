import { strFromU8, unzipSync } from "fflate";
import { expect, it, vi } from "vitest";
import { batchArchive, runBatch, uniqueBatchName, writeBatchArchive } from "./batch.js";

const files = ["first.pdf", "bad.pdf", "last.pdf"].map(name => new File(["fixture"], name));

it("processes in selection order and keeps going after a failed file", async () => {
  let active = 0;
  const convert = vi.fn(async (file: File) => {
    expect(++active).toBe(1);
    await Promise.resolve();
    active--;
    if (file === files[1]) throw new Error("broken");
    return file.name;
  });
  const entries = await runBatch(files, new AbortController().signal, convert, () => "bad-pdf");
  expect(convert.mock.calls.map(([file]) => file.name)).toEqual(files.map(file => file.name));
  expect(entries.map(({ status }) => status)).toEqual(["done", "error", "done"]);
  expect(entries[1]).toMatchObject({ error: "bad-pdf" });
});

it("preserves finished outputs, discards the late result and never opens waiting files on cancel", async () => {
  const ac = new AbortController();
  const convert = vi.fn(async (file: File) => {
    if (file === files[1]) ac.abort();
    return file.name;
  });
  const result = await runBatch(files, ac.signal, convert, () => "error");
  expect(convert).toHaveBeenCalledTimes(2);
  expect(result.map(view => view.status)).toEqual(["done", "skipped", "skipped"]);
});

it("disambiguates duplicate and Windows-reserved names and packages exact bytes", async () => {
  const used = new Set<string>();
  const names = ["book.html", "Book.html", "book (2).html", "CON.pdf", "../x.zip"].map(name => uniqueBatchName(name, used));
  expect(names).toEqual(["book.html", "Book (2).html", "book (2) (2).html", "_CON.pdf", ".._x.zip"]);
  const archive = await batchArchive(names.map((name, i) => ({ name, blob: new Blob(["file " + i]) })), new AbortController().signal);
  const contents = unzipSync(new Uint8Array(await archive.arrayBuffer()));
  expect(Object.keys(contents)).toEqual(names);
  expect(Object.values(contents).map(x => strFromU8(x))).toEqual(names.map((_, i) => "file " + i));
});

it("writes a single archive above the former 256 MiB cap without retaining it in memory", async () => {
  const mb = new Uint8Array(1_000_000);
  const large = new Blob(Array(270).fill(new Blob([mb])));
  const small = new Blob(["a separate file"]);
  let bytes = 0;
  let chunks = 0;
  let closed = false;
  const stream = new WritableStream<Uint8Array>({
    write(data) { bytes += data.byteLength; chunks++; },
    close() { closed = true; },
  });
  await writeBatchArchive([{ name: "large.pdf", blob: large }, { name: "small.pdf", blob: small }],
    stream, new AbortController().signal);
  expect(bytes).toBeGreaterThan(270_000_000);
  expect(chunks).toBeGreaterThan(2);
  expect(closed).toBe(true);
}, 25_000);

it("aborts the destination instead of committing a partial ZIP", async () => {
  const ac = new AbortController();
  const close = vi.fn();
  const abort = vi.fn();
  const stream = new WritableStream<Uint8Array>({
    write() { ac.abort(); },
    close, abort,
  });
  await expect(writeBatchArchive([{ name: "book.pdf", blob: new Blob(["test"]) }], stream, ac.signal)).rejects.toBeTruthy();
  expect(close).not.toHaveBeenCalled();
  expect(abort).toHaveBeenCalledOnce();
});
