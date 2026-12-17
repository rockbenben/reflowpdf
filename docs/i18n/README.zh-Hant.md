# ReflowPDF

> 在瀏覽器本機把 PDF 放大、分欄或轉成離線網頁，讓手機閱讀更舒服。

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 開源計畫 #017](https://img.shields.io/badge/365%20%E9%96%8B%E6%BA%90%E8%A8%88%E7%95%AB-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ 線上試用](https://pdf.newzone.top/zh-hant/)

[English](../../README.md) · [简体中文](../../README.zh.md) · **繁體中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![ReflowPDF 工作台：自動適配、分欄裁切與 PDF 轉 HTML](../../docs/screenshot.png)

ReflowPDF 把手機上字太小、得不停雙指縮放的 PDF 變成讀得下去的版本。自動適配、分欄裁切和 PDF 轉 HTML 三個工具共用一個工作台，所有處理都在裝置本機完成，引擎是編譯成 WebAssembly 的 [k2pdfopt](https://www.willus.com/k2pdfopt/)。

- **欄位感知重排，不是單純縮放**：**自動適配**會辨識欄位和區塊，保留顏色與向量；**智慧混合**還把全寬標題與摘要重排成大字（僅電子版 PDF）。
- **無損分欄**：以 pdf-lib 裁切而不點陣化，文字仍可選取，內部連結與書籤會重新對應到所屬分欄，並支援奇偶頁分開設定、指定頁碼和自訂閱讀順序。
- **離線 HTML 閱讀頁**：**PDF 轉 HTML** 匯出 AVIF / WebP / JPEG 頁面，PDF 書籤產生帶頁碼的多層目錄，可匯出單一檔案或 ZIP。
- **預設本機處理**：k2pdfopt 與 MuPDF 以 WebAssembly 在 Web Worker 裡執行，不上傳、免帳號、無後端；約 36 MB 的引擎（含 CJK 字型）首次下載後快取在 IndexedDB。
- **免費開源**：AGPL-3.0，介面支援 19 種語言，無需安裝，任何現代桌面或行動瀏覽器都能用。

## 支援範圍

| 方面 | 說明 |
| --- | --- |
| 輸入 | 有文字層的電子版 PDF（論文、報告、折頁、拼版）；掃描件仍可放大或分欄，但「重排文字」需要 OCR，目前不支援 |
| 輸出 | 手機或平板版 PDF、無損向量分欄 PDF、含 AVIF / WebP / JPEG 頁面的離線 HTML |
| 瀏覽器 | 任何現代桌面或行動瀏覽器；「自動適配」首次會下載約 36 MB 引擎，之後快取在 IndexedDB |
| 檔案去向 | 不上傳、免帳號、無後端，轉換在瀏覽器的 Web Worker 裡完成 |
| 介面語言 | 19 種，見上方語言連結；根路徑會辨識瀏覽器語言並記住上次選擇 |
| 授權 | AGPL-3.0，因為發佈的 `.wasm` 內含 MuPDF（AGPL-3.0）與 k2pdfopt（GPL-3.0） |

## 能做什麼

**自動適配：一鍵轉換，四種排版。**

| 排版方式 | 效果 | 適合 |
| --- | --- | --- |
| **放大閱讀**（預設） | 保留顏色與向量，自動辨識欄位和區塊，每塊放大成一頁 | 多欄論文、含圖表的報告 |
| **智慧混合** | 雙欄區塊保持向量放大，全寬標題和摘要重排成大字（僅電子版，掃描件退回放大閱讀） | 頁內單雙欄混排的論文 |
| **保留原版面** | 每頁原樣縮放到手機寬度，保留向量和顏色 | 對照原文、查看整頁圖表 |
| **重排文字** | 正文按螢幕寬度重新換行，排成單欄大字；會點陣化、失色，複雜表格可能錯位 | 小說、說明等純文字長文 |

單欄文件裡「放大閱讀」和「保留原版面」看起來一樣，純雙欄文件裡「智慧混合」接近「放大閱讀」，介面卡片說明已註明。目標裝置可切換手機和平板；「重排文字」下可調字級縮放、原稿最多辨識幾欄（1 / 2 / 4）和去除白邊。

**分欄裁切：無損向量。** 用 pdf-lib 裁切而不點陣化：文字仍可選取，顏色和清晰度不變，內部連結與書籤會重新對應到所屬分欄。可手動拖紅線或自動辨識欄線，預設 2 / 3 / 4 欄和 2×2（行列最多 12），支援接縫重疊（pt）和保留整頁頁碼（如 `1, 8-9`）。**奇偶頁分開設定**讓奇數頁和偶數頁各有獨立的欄數、行數、裁切線與閱讀順序；**指定頁碼**能在同一份 PDF 裡混排不同網格（如預設 3 欄，第 `5, 8-10` 頁改成 4 欄）。閱讀順序支援從左到右、從右到左和自訂，多列時每個分塊都能單獨拖；**裁切預覽**按最終輸出順序翻頁，確認後再下載。

**PDF 轉 HTML：可離線滾動的網頁。** 頁面轉成 AVIF（預設）、WebP 或 JPEG，寬度 800 / 1200 / 1600 px 或自訂，品質有「較小檔案 40 / 均衡 50 / 更清晰 65」預設，也能手填 1–100。可匯出單一自包含 HTML，或含 `index.html` 與 `images/` 的 ZIP（避開 Base64 約 33% 的體積膨脹）。PDF 書籤會產生帶頁碼的多層目錄，點擊即可跳轉。轉換或裁切後點「匯出為 HTML…」可直接沿用處理後的 PDF，無需重新上傳，結果會顯示相對輸入檔案的體積變化。效能足夠的桌面裝置會啟用兩個 AVIF Worker，9 頁樣本的等待時間從 4.46 秒降到 2.88 秒，輸出逐位元組一致；實測資料見 [AVIF 實測紀錄](../../docs/avif-benchmark.md)。

## 快速開始

1. 開啟 <https://pdf.newzone.top/zh-hant/>（根路徑會依瀏覽器語言跳轉，也可從右上角切換 19 種語言，如 `/zh/`、`/ja/`、`/de/`、`/ar/`）。
2. 把 PDF 拖進頁面。
3. 選擇工具：
   - **自動適配**：論文、報告和純文字文件先從這裡試，預設「放大閱讀」。
   - **分欄裁切**：多欄網格、三折頁宣傳冊。
   - **PDF 轉 HTML**：想要離線滾動網頁時用。
4. 預覽結果並下載。轉換或裁切完成後，點「匯出為 HTML…」可以直接把結果交給 HTML 匯出。

## 使用說明

**首次執行。**「自動適配」會下載約 36 MB 引擎（含 CJK 字型），有即時位元組進度與取消按鈕；之後存在 IndexedDB 裡依 ETag 校驗更新，再次開啟不必重下。「分欄裁切」和「PDF 轉 HTML」不需要 k2pdfopt 引擎。

**封面在最右欄的三折頁。** 選「分欄裁切」→ **3 欄**，開啟**奇偶頁分開設定**；奇數頁選**自訂**，把 C 拖到 A 前面（C → A → B），偶數頁保持從左到右（A → B → C）。翻到對應頁面後直接拖動裁切線。

**同一份 PDF 混排多種網格。** 先設 3 欄，點**指定頁碼**輸入原 PDF 頁碼（如 `5` 或 `5, 8-10`），再把這幾頁改成 4 欄；想每兩欄一起讀就改成 2 欄。優先順序：保留整頁 > 指定頁碼 > 奇偶頁 > 預設方案。

瀏覽器會記住上次使用的工具、排版、裝置和匯出選項。換 PDF 時會重設裁切線、指定頁碼和保留整頁的頁碼；PDF 內容與檔名不會儲存。

## 限制

- **整頁滿寬的密集單欄文件**無法「既保留版面又把字變大」。資訊密度決定了只能二選一：「保留原版面」字小，「重排文字」會打散版面。「智慧混合」只對有文字層的電子版 PDF 有效，掃描件會退回「放大閱讀」；OCR 尚未實作。
- **不做表格與公式的語意重建。** 工具只負責放大和裁切，不會把寬表格重排成手機直式表格。那需要 Adobe Liquid Mode 或 MinerU 一類的 AI 版面模型與後端上傳，與本機處理衝突。
- **PDF 轉 HTML 的頁面是圖片。** 正文不能搜尋或複製，AVIF 編碼較慢，純文字或向量 PDF 轉換後可能變大。
- **分欄裁切拆不開跨裁切線的內容**（通欄標題、大圖、表格可能被切開），每種頁面網格需要單獨設方案；掃描件自動辨識欄線可能不準。
- **引擎約 36 MB**，弱網下首次「自動適配」需要等一次；裝置預設的像素與 DPI 仍需按實機校準（見 `src/engine/flags.ts` 的 `DEVICES`）。

## 從原始碼建置

```bash
bash scripts/fetch-src.sh          # 取得 k2pdfopt v2.55 + MuPDF 1.23.7 原始碼
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # 單元測試 + 引擎整合測試
npm run build:pages && npx vite preview
```

> 視覺 token 集中在 `DESIGN.md`，`npm run audit:design` 會檢查各處取值是否一致。不要用 `npm run dev` 預覽，Vite dev 不允許從原始碼 `import()` `publicDir` 裡的引擎。部署、架構與 `convertPdf` API 見 [docs/development.md](../../docs/development.md)。

## 授權與致謝

本專案以 **AGPL-3.0** 發佈，因為發佈的 `.wasm` 內含 [MuPDF](https://mupdf.com/)（**AGPL-3.0** 或商業授權）與 [k2pdfopt](https://www.willus.com/k2pdfopt/)（**GPL-3.0**），二者的 copyleft 約束整個發佈，完整文本見 [`LICENSE`](../../LICENSE)。感謝 willus.com 的 k2pdfopt 與 Artifex 的 MuPDF。**分欄裁切**的互動思路借鑑自 [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor)（`pdfcolumnsplitter.html`，MIT），也感謝 mrfragger 在 [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) 中細緻的測試與回饋。

## 關於 365 開源計畫

[365 開源計畫](https://github.com/rockbenben/365opensource) 的第 **#017** 個專案——一人 + AI，一年 300+ 個開源專案。

[提交你的需求 →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
