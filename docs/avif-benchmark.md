# AVIF export measurements

These local measurements guide the presets. They do not predict the size of the 120-page brochure in [issue #2](https://github.com/rockbenben/reflowpdf/issues/2), which was unavailable.

## Encoder comparison

Node 26.12.1, @jsquash/avif 2.1.1, single-thread WASM, 8-bit RGBA input. Render the first page of each of the single-col, two-col and colorbox fixtures with Poppler at 1200 px wide. The fourth input is a 1200 × 1500 canvas with 57 lines of 12–23 px Arial in green, red, blue and charcoal on a white to pale green gradient. Reuse identical pixels for all configurations.

After one warm-up, encode the four inputs sequentially three times per configuration, reversing configuration order between rounds. Times are medians for the four pages combined, excluding PDF rendering and HTML packaging. Sizes are sums of encoded AVIF bytes. The last column compares the decoded color text page to its original RGB pixels using PSNR. Higher means lower pixel error. It is only a proxy for readability.

| Quality | Speed | Subsample | Bytes | Time (ms) | Color text (dB) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 40 | 8 | 1 | 394381 | 1369 | 29.48 |
| 40 | 8 | 3 | 403113 | 1635 | 35.49 |
| 50 | 8 | 1 | 446068 | 1434 | 30.13 |
| 50 | 8 | 3 | 455099 | 1693 | 37.88 |
| 50 | 6 | 1 | 415360 | 4105 | 30.34 |
| 50 | 6 | 3 | 420058 | 5171 | 39.06 |
| 65 | 8 | 1 | 523647 | 1532 | 30.52 |
| 65 | 8 | 3 | 539526 | 1869 | 40.36 |

Keep speed 8. At quality 50 and subsample 3, speed 6 saved 7.7% but took about three times as long. At speed 8, switching subsample from 1 to 3 cost 2.0% in size and preserved colored strokes better. The two monochrome text pages had unchanged PSNR at equal quality and speed. Use subsample 3 at quality 50 and above, including the 65 preset. Use 1 at lower settings to favor size. The 40 preset saved 13.3% over the new balanced preset.

## Browser check

In a local Chromium production preview, concatenate the first pages of two-col, single-col and colorbox three times. Export this nine-page PDF as single HTML at 1200 px and quality 50. Simulate two and eight reported logical processors on the same host to exercise both scheduling paths. Time from pressing export until the download becomes available.

| AVIF workers | First run | Repeat |
| ---: | ---: | ---: |
| 1 | 4.46 s | 3.90 s |
| 2 | 2.88 s | 2.90 s |

The saved files were byte-identical. This small vector PDF grew from 23 KiB to 1.9 MiB when rasterized. Keep the original PDF when small size, selectable text or zoom fidelity matter more than an offline HTML reader.
