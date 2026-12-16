import type { HtmlOptions } from "./pdfToHtml.js";

self.onmessage = async ({ data }: MessageEvent<{
  image: ImageData;
  format: HtmlOptions["format"];
  quality: number;
}>) => {
  const { image, format, quality } = data;
  try {
    const bytes = format === "avif"
      ? await (await import("@jsquash/avif/encode.js")).default(image, {
          quality, speed: 8,
          // Preserve fine colored lettering except in the compact quality range.
          subsample: quality < 50 ? 1 : 3,
        })
      : format === "webp"
        ? await (await import("@jsquash/webp/encode.js")).default(image, { quality })
        : await (await import("@jsquash/jpeg/encode.js")).default(image, { quality });
    self.postMessage(bytes, { transfer: [bytes] });
  } catch (error) {
    self.postMessage(String(error));
  }
};
