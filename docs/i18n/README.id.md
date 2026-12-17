# ReflowPDF

> Perbesar, potong kolom, atau ekspor PDF ke HTML offline agar nyaman dibaca di ponsel — semuanya di browser.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Coba sekarang](https://pdf.newzone.top/id/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · **Bahasa Indonesia** · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Area kerja ReflowPDF: Penyesuaian otomatis, Potong kolom, dan PDF ke HTML](../../docs/screenshot-en.png)

ReflowPDF mengubah PDF yang teksnya terlalu kecil di ponsel menjadi dokumen yang benar-benar bisa dibaca. Tiga alat berbagi satu area kerja — **Penyesuaian otomatis**, **Potong kolom**, dan **PDF ke HTML** — dan berkas tidak pernah meninggalkan browser; mesinnya [k2pdfopt](https://www.willus.com/k2pdfopt/) yang dikompilasi ke WebAssembly.

- **Penyesuaian yang memahami kolom, bukan sekadar zoom** — **Penyesuaian otomatis** mendeteksi kolom dan area, mempertahankan warna dan vektor, dan **Hibrida pintar** mereflow judul serta abstrak selebar halaman menjadi teks besar (khusus PDF digital).
- **Potong kolom tanpa rugi** — memotong dengan pdf-lib alih-alih merasterisasi: teks tetap bisa dipilih dan tautan serta markah dipetakan ulang ke bagian yang benar; tersedia pengaturan halaman ganjil dan genap terpisah, rentang halaman, dan urutan baca khusus.
- **Pembaca HTML offline** — **PDF ke HTML** mengekspor halaman AVIF / WebP / JPEG dengan daftar isi bertingkat dari markah PDF, sebagai satu file atau ZIP.
- **Lokal secara bawaan** — k2pdfopt dan MuPDF berjalan sebagai WebAssembly di Web Worker; tanpa unggah, akun, atau backend, dan mesin ~36 MB (termasuk font CJK) di-cache setelah pemakaian pertama.
- **Gratis dan open source** — AGPL-3.0, 19 bahasa antarmuka, tanpa pemasangan, di browser desktop atau seluler modern apa pun.

## Dukungan

| Aspek | Yang Anda dapatkan |
| --- | --- |
| Masukan | PDF digital berlapis teks (makalah, laporan, brosur, kisi N×M). Hasil pindai tetap bisa diperbesar atau dipotong, tetapi **Reflow teks** butuh OCR yang belum tersedia. |
| Keluaran | PDF untuk ponsel atau tablet, PDF terpotong vektor tanpa rugi, atau halaman HTML offline berisi gambar AVIF / WebP / JPEG |
| Browser | Browser desktop atau seluler modern apa pun. Penyesuaian otomatis mengunduh mesin ~36 MB sekali, lalu menyimpannya di IndexedDB. |
| Ke mana berkas pergi | Tidak ke mana-mana — konversi berjalan di Web Worker pada perangkat Anda. Tanpa unggah, akun, atau backend. |
| Bahasa antarmuka | 19, tertaut di atas; URL akar mendeteksi bahasa browser dan mengingat pilihan terakhir. |
| Lisensi | AGPL-3.0, karena `.wasm` yang didistribusikan memuat MuPDF (AGPL-3.0) dan k2pdfopt (GPL-3.0). |

## Yang bisa dilakukan

**Penyesuaian otomatis — sekali klik, empat tata letak.**

| Tata letak | Efek | Cocok untuk |
| --- | --- | --- |
| **Perbesar** (bawaan) | Menjaga warna dan vektor; mendeteksi kolom dan area lalu menaruh masing-masing di halaman sendiri selebar perangkat | makalah multikolom dan laporan bergambar |
| **Hibrida pintar** | Area dua kolom tetap vektor dan diperbesar; judul serta abstrak lebar penuh direflow jadi teks besar (hanya PDF digital; hasil pindai kembali ke Perbesar) | halaman campuran satu dan dua kolom |
| **Pertahankan tata letak** | Tiap halaman asli → satu halaman diskalakan selebar ponsel, vektor dan warna utuh | membandingkan dengan aslinya, melihat gambar utuh |
| **Reflow teks** | Mereflow badan teks jadi satu kolom besar; diraster, kehilangan warna, tabel rumit bisa rusak | novel, catatan, dan prosa |

Pada halaman satu kolom **Perbesar** dan **Pertahankan tata letak** tampak sama; pada halaman dua kolom murni **Hibrida pintar** mendekati **Perbesar**. Perangkat target berganti antara Ponsel dan Tablet; **Reflow teks** menampilkan skala font, maksimum kolom yang dideteksi (1 / 2 / 4), dan pangkas margin putih.

**Potong kolom — vektor tanpa rugi.** Memotong dengan pdf-lib tanpa rasterisasi: teks tetap bisa dipilih, warna dan ketajaman utuh, tautan internal dan markah dipetakan ulang ke potongan yang tepat. Seret garis merah atau pakai deteksi kolom otomatis; tersedia preset 2 / 3 / 4 kolom dan 2×2 (hingga 12 baris dan kolom), tumpang tindih dalam pt, dan halaman yang dipertahankan utuh (`1, 8-9`). **Pisahkan pengaturan halaman ganjil dan genap** memberi tiap paritas kisi dan urutan baca sendiri; **Rentang halaman** mencampur kisi dalam satu PDF (bawaan 3 kolom, 4 kolom di halaman `5, 8-10`). Urutan baca bisa kiri ke kanan, kanan ke kiri, atau kustom — seret kolom, atau potongan satu per satu pada tata letak beberapa baris. **Pratinjau** menelusuri halaman dalam urutan keluaran akhir sebelum diunduh.

**PDF ke HTML — pembaca offline dengan gulir.** Halaman menjadi AVIF (bawaan), WebP, atau JPEG pada 800 / 1200 / 1600 px atau lebar kustom, dengan preset **Ringkas** (40), **Seimbang** (50), dan **Lebih tajam** (65) atau nilai 1–100. Ekspor satu file HTML mandiri atau ZIP berisi `index.html` dan `images/` (menghindari ~33% tambahan Base64 pada gambar). Markah PDF menjadi daftar isi bertingkat dengan nomor halaman yang bisa diklik. Setelah reflow atau potong, **Ekspor sebagai HTML…** memakai ulang PDF yang sudah diproses tanpa unggah ulang dan menunjukkan selisih ukuran terhadap aslinya. Di desktop yang mampu, hingga dua worker AVIF berjalan: sampel 9 halaman turun dari 4,46 dtk ke 2,88 dtk dengan keluaran identik byte demi byte — lihat [pengukuran AVIF](../../docs/avif-benchmark.md).

## Mulai cepat

1. Buka <https://pdf.newzone.top/id/> — URL akar mendeteksi bahasa Anda, atau pilih dari menu kanan atas (19 bahasa seperti `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Jatuhkan PDF ke halaman.
3. Pilih alat:
   - **Penyesuaian otomatis** untuk makalah, laporan, dan prosa — mulai dengan **Perbesar**.
   - **Potong kolom** untuk kisi multikolom dan brosur lipat tiga.
   - **PDF ke HTML** untuk halaman offline yang bisa digulir.
4. Lihat hasilnya lalu unduh. Setelah Penyesuaian otomatis atau Potong kolom, **Ekspor sebagai HTML…** membawa hasil langsung ke pengekspor HTML.

## Penggunaan

**Pertama kali.** Penyesuaian otomatis mengunduh mesin ~36 MB (termasuk font CJK) dengan progres byte dan tombol Batal; lalu tersimpan di IndexedDB dan divalidasi ulang lewat ETag, sehingga kunjungan berikutnya tidak mengunduh lagi. Potong kolom dan PDF ke HTML tidak memerlukan mesin k2pdfopt.

**Brosur lipat tiga dengan sampul di kanan.** Pilih **Potong kolom** → **3 kolom**, aktifkan **Pisahkan pengaturan halaman ganjil dan genap**, di **Halaman ganjil** pilih **Kustom** dan pindahkan C ke sebelum A (C → A → B); **Halaman genap** biarkan Kiri ke kanan (A → B → C). Buka halaman terkait lalu seret garis potongnya.

**Beberapa kisi dalam satu PDF.** Mulai dengan 3 kolom, buka **Rentang halaman**, masukkan nomor halaman asli (mis. `5, 8-10`), lalu pilih 4 kolom untuk halaman itu — atau 2 untuk membaca tiap pasang kolom. Prioritas: halaman utuh > rentang halaman > ganjil/genap > tata letak bawaan.

Browser mengingat alat, tata letak, perangkat, dan opsi ekspor terakhir. Mengganti PDF mengatur ulang garis potong, rentang halaman, dan halaman utuh; isi dan nama berkas PDF tidak pernah disimpan.

## Batasan

- **Tata letak dan teks lebih besar tidak bisa berjalan bersamaan pada satu kolom selebar penuh.** Kepadatan informasi menyisakan dua pilihan: **Pertahankan tata letak** (teks kecil) atau **Reflow teks** (tata letak rusak). **Hibrida pintar** hanya membantu PDF digital berlapis teks; hasil pindai kembali ke **Perbesar** dan OCR belum ada.
- **Tanpa rekonstruksi semantik tabel atau rumus.** ReflowPDF memperbesar dan memotong; ia tidak menyusun ulang tabel lebar untuk layar potret. Itu butuh model tata letak AI (kelas Adobe Liquid Mode / MinerU) plus backend, bertentangan dengan pemrosesan lokal.
- **Halaman PDF ke HTML adalah gambar.** Teks tidak bisa dicari atau disalin, AVIF lambat, dan PDF teks atau vektor kecil bisa membesar setelah diraster.
- **Potong kolom tidak memisahkan konten yang melintasi garis potong** (judul, gambar, tabel lebar penuh bisa terpotong), dan setiap kisi butuh tata letak sendiri; deteksi otomatis pada hasil pindai bisa meleset.
- **Mesin berukuran ~36 MB** pada Penyesuaian otomatis pertama (termasuk base-14 dan font CJK), dan preset piksel/DPI masih perlu dikalibrasi di ponsel nyata (`DEVICES` di `src/engine/flags.ts`).

## Bangun dari sumber

```bash
bash scripts/fetch-src.sh          # ambil k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # tes unit + integrasi mesin
npm run build:pages && npx vite preview
```

> Token visual ada di `DESIGN.md`; `npm run audit:design` memeriksa kecocokannya. Jangan pakai `npm run dev` untuk pratinjau — Vite dev tidak bisa `import()` mesin yang disajikan dari `publicDir`. Deploy, arsitektur, dan API `convertPdf` ada di [docs/development.md](../../docs/development.md).

## Lisensi dan kredit

Dirilis di bawah **AGPL-3.0** karena `.wasm` yang didistribusikan memuat [MuPDF](https://mupdf.com/) (**AGPL-3.0** / komersial) dan [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); copyleft keduanya mengikat seluruh distribusi (teks lengkap di [`LICENSE`](../../LICENSE)). Terima kasih kepada willus.com (k2pdfopt) dan Artifex (MuPDF). **Potong kolom** terinspirasi dari [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), dan pengujian rinci di [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) membentuk PDF ke HTML serta perbaikan pemotongan.

## Tentang 365 Open Source Plan

Proyek **#017** dari [365 Open Source Plan](https://github.com/rockbenben/365opensource) — satu orang + AI, 300+ proyek open-source dalam setahun.

[Ajukan ide Anda →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
