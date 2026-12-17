# ReflowPDF

> Phóng to, cắt chia cột hoặc xuất PDF thành HTML ngoại tuyến để đọc thoải mái trên điện thoại — tất cả trong trình duyệt.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Dùng thử](https://pdf.newzone.top/vi/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · **Tiếng Việt** · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Bàn làm việc ReflowPDF: Tự động thích ứng, Cắt chia cột và PDF sang HTML](../../docs/screenshot-en.png)

ReflowPDF biến PDF có chữ quá nhỏ trên điện thoại thành bản đọc được thật sự. Ba công cụ dùng chung một bàn làm việc — **Tự động thích ứng**, **Cắt chia cột** và **PDF sang HTML** — và tệp không bao giờ rời trình duyệt; bộ máy là [k2pdfopt](https://www.willus.com/k2pdfopt/) được biên dịch sang WebAssembly.

- **Dàn lại theo cột, không chỉ thu phóng** — **Tự động thích ứng** nhận diện cột và vùng, giữ màu và vector, còn **Kết hợp thông minh** dàn lại tiêu đề và tóm tắt hết chiều rộng thành chữ lớn (chỉ PDF kỹ thuật số).
- **Cắt chia cột không mất dữ liệu** — cắt bằng pdf-lib thay vì raster hóa: chữ vẫn chọn được, liên kết và dấu trang được ánh xạ lại đúng mảnh; có cài đặt riêng cho trang lẻ và trang chẵn, phạm vi trang và thứ tự đọc tùy chỉnh.
- **Trình đọc HTML ngoại tuyến** — **PDF sang HTML** xuất các trang AVIF / WebP / JPEG kèm mục lục nhiều cấp từ dấu trang, dạng một tệp hoặc ZIP.
- **Mặc định chạy cục bộ** — k2pdfopt và MuPDF chạy dạng WebAssembly trong Web Worker; không tải lên, không tài khoản, không máy chủ, và bộ máy ~36 MB (gồm phông CJK) được lưu đệm sau lần chạy đầu.
- **Miễn phí và mã nguồn mở** — AGPL-3.0, 19 ngôn ngữ giao diện, không cần cài đặt, chạy trên mọi trình duyệt hiện đại trên máy tính hoặc điện thoại.

## Hỗ trợ

| Khía cạnh | Bạn nhận được |
| --- | --- |
| Đầu vào | PDF kỹ thuật số có lớp chữ (bài báo, báo cáo, tờ gấp, lưới N×M). Bản quét vẫn phóng to hoặc cắt được, nhưng **Dàn lại chữ** cần OCR, hiện chưa có. |
| Đầu ra | PDF cho điện thoại hoặc máy tính bảng, PDF cắt vector không mất dữ liệu, hoặc trang HTML ngoại tuyến với ảnh AVIF / WebP / JPEG |
| Trình duyệt | Mọi trình duyệt hiện đại trên máy tính hoặc điện thoại. Tự động thích ứng tải bộ máy ~36 MB một lần rồi giữ trong IndexedDB. |
| Tệp đi đâu | Không đi đâu — chuyển đổi chạy trong Web Worker trên thiết bị của bạn. Không tải lên, không tài khoản, không máy chủ. |
| Ngôn ngữ giao diện | 19, liên kết ở trên; URL gốc nhận diện ngôn ngữ trình duyệt và nhớ lựa chọn gần nhất. |
| Giấy phép | AGPL-3.0, vì `.wasm` phân phối chứa MuPDF (AGPL-3.0) và k2pdfopt (GPL-3.0). |

## Nó làm được gì

**Tự động thích ứng — một cú nhấp, bốn bố cục.**

| Bố cục | Tác dụng | Phù hợp nhất |
| --- | --- | --- |
| **Phóng to cột** (mặc định) | Giữ màu và vector; nhận diện cột và vùng rồi đưa mỗi vùng ra trang riêng theo chiều rộng thiết bị | bài báo nhiều cột và báo cáo có hình |
| **Kết hợp thông minh** | Vùng hai cột giữ vector phóng to; tiêu đề và tóm tắt hết chiều ngang dàn lại thành chữ lớn (chỉ PDF kỹ thuật số; bản quét quay về Phóng to cột) | trang trộn một và hai cột |
| **Giữ nguyên bố cục** | Mỗi trang gốc → một trang thu theo chiều rộng điện thoại, giữ vector và màu | so sánh với bản gốc, xem trọn hình |
| **Dàn lại chữ** | Dàn thân bài thành một cột lớn; raster hóa, mất màu, có thể làm vỡ bảng phức tạp | tiểu thuyết, ghi chú và văn xuôi |

Ở trang một cột, **Phóng to cột** và **Giữ nguyên bố cục** trông giống nhau; ở trang hai cột thuần, **Kết hợp thông minh** gần với **Phóng to cột**. Thiết bị đích chuyển giữa Điện thoại và Máy tính bảng; **Dàn lại chữ** có tỷ lệ chữ, số cột tối đa nhận diện (1 / 2 / 4) và cắt lề trắng.

**Cắt chia cột — vector không mất dữ liệu.** Cắt bằng pdf-lib thay vì raster hóa: chữ vẫn chọn được, màu và độ sắc nét giữ nguyên, liên kết nội bộ và dấu trang được ánh xạ lại đúng mảnh. Kéo đường đỏ hoặc dùng tự nhận diện cột; có cài sẵn 2 / 3 / 4 cột và 2×2 (tối đa 12 hàng và cột), chồng lấn theo pt và trang giữ nguyên (`1, 8-9`). **Cài đặt riêng cho trang lẻ và trang chẵn** cho mỗi bên lưới và thứ tự đọc riêng; **Phạm vi trang** trộn nhiều lưới trong một PDF (mặc định 3 cột, trang `5, 8-10` thành 4 cột). Thứ tự đọc là trái sang phải, phải sang trái hoặc tùy chỉnh — kéo cột, hoặc từng mảnh ở bố cục nhiều hàng. **Xem trước** lật trang theo thứ tự xuất cuối cùng trước khi tải xuống.

**PDF sang HTML — trình đọc ngoại tuyến cuộn liên tục.** Trang thành AVIF (mặc định), WebP hoặc JPEG ở 800 / 1200 / 1600 px hoặc chiều rộng tùy chỉnh, với cài sẵn **Nhỏ gọn** (40), **Cân bằng** (50), **Rõ nét** (65) hoặc giá trị 1–100. Xuất một tệp HTML tự chứa hoặc ZIP gồm `index.html` và `images/` (tránh ~33% mà Base64 cộng vào ảnh). Dấu trang PDF thành mục lục nhiều cấp có số trang bấm được. Sau khi dàn lại hoặc cắt, **Xuất dưới dạng HTML…** dùng lại PDF đã xử lý mà không tải lên lại và hiển thị chênh lệch kích thước so với bản gốc. Trên máy tính mạnh, tối đa hai worker AVIF chạy: mẫu 9 trang giảm từ 4,46 giây xuống 2,88 giây, kết quả giống nhau từng byte — xem [đo lường AVIF](../../docs/avif-benchmark.md).

## Bắt đầu nhanh

1. Mở <https://pdf.newzone.top/vi/> — URL gốc nhận diện ngôn ngữ của bạn, hoặc chọn ở menu trên cùng bên phải (19 ngôn ngữ như `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Thả PDF vào trang.
3. Chọn công cụ:
   - **Tự động thích ứng** cho bài báo, báo cáo và văn xuôi — bắt đầu với **Phóng to cột**.
   - **Cắt chia cột** cho lưới nhiều cột và tờ gấp ba.
   - **PDF sang HTML** cho trang ngoại tuyến cuộn được.
4. Xem kết quả và tải xuống. Sau Tự động thích ứng hoặc Cắt chia cột, **Xuất dưới dạng HTML…** đưa kết quả thẳng sang trình xuất HTML.

## Cách dùng

**Lần đầu.** Tự động thích ứng tải bộ máy ~36 MB (kèm phông CJK) với tiến độ theo byte và nút Hủy; sau đó nằm trong IndexedDB và được kiểm tra bằng ETag, nên lần sau không tải lại. Cắt chia cột và PDF sang HTML không cần bộ máy k2pdfopt.

**Tờ gấp ba có bìa ở cột phải.** Chọn **Cắt chia cột** → **3 cột**, bật **Cài đặt riêng cho trang lẻ và trang chẵn**, ở **Trang lẻ** chọn **Tùy chỉnh** và kéo C lên trước A (C → A → B); **Trang chẵn** giữ Trái sang phải (A → B → C). Đến trang tương ứng rồi kéo đường cắt.

**Nhiều lưới trong một PDF.** Bắt đầu 3 cột, mở **Phạm vi trang**, nhập số trang gốc (ví dụ `5, 8-10`) rồi chọn 4 cột cho các trang đó — hoặc 2 để đọc từng cặp cột. Ưu tiên: trang giữ nguyên > phạm vi trang > lẻ/chẵn > bố cục mặc định.

Trình duyệt nhớ công cụ, bố cục, thiết bị và tùy chọn xuất gần nhất. Đổi PDF sẽ đặt lại đường cắt, phạm vi trang và trang giữ nguyên; nội dung và tên tệp PDF không bao giờ được lưu.

## Giới hạn

- **Không thể vừa giữ bố cục _vừa_ phóng to chữ ở một cột hết chiều ngang.** Mật độ thông tin chỉ cho hai lựa chọn: **Giữ nguyên bố cục** (chữ nhỏ) hoặc **Dàn lại chữ** (vỡ bố cục). **Kết hợp thông minh** chỉ giúp PDF kỹ thuật số có lớp chữ; bản quét quay về **Phóng to cột** và chưa có OCR.
- **Không tái tạo bảng hay công thức theo ngữ nghĩa.** ReflowPDF chỉ phóng to và cắt; không dàn lại bảng rộng cho màn hình dọc. Việc đó cần mô hình bố cục AI (cấp Adobe Liquid Mode / MinerU) và máy chủ, mâu thuẫn với xử lý cục bộ.
- **Trang của PDF sang HTML là ảnh.** Không tìm kiếm hay sao chép được chữ, AVIF mã hóa lâu, và PDF chữ/vector nhỏ có thể lớn hơn sau khi raster hóa.
- **Cắt chia cột không tách nội dung vắt qua đường cắt** (tiêu đề, hình, bảng hết chiều ngang có thể bị cắt) và mỗi lưới cần bố cục riêng; tự nhận diện trên bản quét có thể sai.
- **Bộ máy ~36 MB** ở lần Tự động thích ứng đầu (kèm base-14 và phông CJK), và cài sẵn pixel/DPI vẫn cần hiệu chỉnh trên máy thật (`DEVICES` trong `src/engine/flags.ts`).

## Dựng từ mã nguồn

```bash
bash scripts/fetch-src.sh          # tải k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # kiểm thử đơn vị + tích hợp bộ máy
npm run build:pages && npx vite preview
```

> Mã thiết kế nằm trong `DESIGN.md`; `npm run audit:design` kiểm tra các bản sao khớp nhau. Đừng dùng `npm run dev` để xem trước — Vite dev không `import()` được bộ máy phục vụ từ `publicDir`. Triển khai, kiến trúc và API `convertPdf` ở [docs/development.md](../../docs/development.md).

## Giấy phép và ghi công

Phát hành theo **AGPL-3.0** vì `.wasm` phân phối chứa [MuPDF](https://mupdf.com/) (**AGPL-3.0** / thương mại) và [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); copyleft mạnh của chúng chi phối toàn bộ phân phối (toàn văn trong [`LICENSE`](../../LICENSE)). Cảm ơn willus.com (k2pdfopt) và Artifex (MuPDF). **Cắt chia cột** lấy cảm hứng từ [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), và các thử nghiệm chi tiết trong [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) đã định hình PDF sang HTML cùng các bản sửa lỗi cắt.

## Giới thiệu về 365 Open Source Plan

Dự án **#017** của [365 Open Source Plan](https://github.com/rockbenben/365opensource) — một người + AI, hơn 300 dự án mã nguồn mở trong một năm.

[Gửi ý tưởng của bạn →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
