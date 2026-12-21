export class HtmlPageRangeError extends Error {
  constructor() { super("Invalid HTML export page range"); }
}

function parse(spec: string): Array<readonly [number, number]> {
  if (!spec.trim()) return [];
  return spec.split(/[,，]/).map(value => {
    const match = /^\s*(\d+)(?:\s*[-–—]\s*(\d+))?\s*$/.exec(value);
    if (!match) throw new HtmlPageRangeError();
    const first = Number(match[1]), last = Number(match[2] ?? match[1]);
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 1 || first > last) {
      throw new HtmlPageRangeError();
    }
    return [first, last] as const;
  });
}

export function validHtmlPageRange(spec: string): boolean {
  try { parse(spec); return true; } catch { return false; }
}

/** Count unique selected pages without expanding large intervals. */
export function countHtmlPages(spec: string): number | null {
  let ranges: Array<readonly [number, number]>;
  try { ranges = parse(spec); } catch { return null; }
  if (!ranges.length) return null;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let total = 0;
  let [curFirst, curLast] = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    const [nextFirst, nextLast] = sorted[i];
    if (nextFirst <= curLast + 1) {
      if (nextLast > curLast) curLast = nextLast;
    } else {
      total += curLast - curFirst + 1;
      curFirst = nextFirst;
      curLast = nextLast;
    }
  }
  return total + (curLast - curFirst + 1);
}

/** Return unique source pages in document order; ranges are bounded before expansion. */
export function selectHtmlPages(spec: string, pageCount: number): number[] {
  const ranges = parse(spec);
  if (ranges.some(([, last]) => last > pageCount)) throw new HtmlPageRangeError();
  if (!ranges.length) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages = new Set<number>();
  for (const [first, last] of ranges) for (let n = first; n <= last; n++) pages.add(n);
  return [...pages].sort((a, b) => a - b);
}
