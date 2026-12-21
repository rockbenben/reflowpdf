# ReflowPDF

> 把手机上字太小的 PDF 放大、分栏或转成离线网页，全部在浏览器本地完成。

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE) [![365 开源计划 #017](https://img.shields.io/badge/365%20%E5%BC%80%E6%BA%90%E8%AE%A1%E5%88%92-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ 在线试用](https://pdf.newzone.top/zh/) · [English](README.md)

[English](README.md) · **简体中文** · [繁體中文](docs/i18n/README.zh-Hant.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Español](docs/i18n/README.es.md) · [Português](docs/i18n/README.pt.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Italiano](docs/i18n/README.it.md) · [Русский](docs/i18n/README.ru.md) · [العربية](docs/i18n/README.ar.md) · [हिन्दी](docs/i18n/README.hi.md) · [Bahasa Indonesia](docs/i18n/README.id.md) · [ไทย](docs/i18n/README.th.md) · [Türkçe](docs/i18n/README.tr.md) · [Tiếng Việt](docs/i18n/README.vi.md) · [বাংলা](docs/i18n/README.bn.md) · [Magyar](docs/i18n/README.hu.md)

![ReflowPDF 工作台：自动适配、分栏裁切与 PDF 转 HTML](docs/screenshot.png)

ReflowPDF 把手机上字太小、要不停两指缩放的 PDF 变成读得下去的版本。自动适配、分栏裁切和 PDF 转 HTML 三个工具共用一个工作台，全部处理都在设备本地完成，引擎是编译成 WebAssembly 的 [k2pdfopt](https://www.willus.com/k2pdfopt/)。

- **列感知重排，不是简单缩放**：**自动适配**会识别栏目和区块，保留颜色和矢量；**智能混合**还把全宽标题和摘要重排成大字（仅电子版 PDF）。
- **无损分栏**：用 pdf-lib 裁切而不栅格化，文字仍可选中，内部链接和书签会重新映射到对应分栏，还支持奇偶页分开设置、指定页码和自定义阅读顺序。
- **离线 HTML 阅读页**：**PDF 转 HTML** 导出 AVIF / WebP / JPEG 页面，PDF 书签生成带页码的多级目录，可导出单文件或 ZIP。
- **默认本地处理**：k2pdfopt 和 MuPDF 以 WebAssembly 运行在 Web Worker 里，不上传、无账号、无后端；约 36 MB 的引擎（含 CJK 字体）首次下载后缓存在 IndexedDB。
- **免费开源**：AGPL-3.0，界面支持 19 种语言，无需安装，任意现代桌面或移动浏览器都能用。

## 支持范围

| 方面 | 说明 |
| --- | --- |
| 输入 | 有文字层的电子版 PDF（论文、报告、折页、拼版）；扫描件仍可放大或分栏，但「重排文字」需要 OCR，暂未实现 |
| 输出 | 手机或平板版 PDF、无损矢量分栏 PDF、带 AVIF / WebP / JPEG 页面的离线 HTML |
| 浏览器 | 任意现代桌面或移动浏览器；「自动适配」首次会下载约 36 MB 引擎，之后缓存在 IndexedDB |
| 文件去向 | 不上传、无账号、无后端，转换在浏览器的 Web Worker 里完成 |
| 界面语言 | 19 种，见上方语言链接；根路径会识别浏览器语言并记住上次选择 |
| 许可 | AGPL-3.0，因为分发的 `.wasm` 内含 MuPDF（AGPL-3.0）与 k2pdfopt（GPL-3.0） |

## 能做什么

**自动适配：一键转换，四种排版。**

| 排版方式 | 效果 | 适合 |
| --- | --- | --- |
| **放大阅读**（默认） | 保留颜色与矢量，自动识别栏目和区块，每块放大成一页 | 多栏论文、带图表的报告 |
| **智能混合** | 双栏区块保持矢量放大，全宽标题和摘要重排成大字（仅电子版，扫描件退回放大阅读） | 页内单双栏混排的论文 |
| **保留原版式** | 每页原样缩放到手机宽度，保留矢量和颜色 | 对照原文、查看整页图表 |
| **重排文字** | 正文按屏幕宽度重新换行，排成单栏大字；会栅格化、丢颜色，复杂表格可能错位 | 小说、说明等纯文字长文 |

单栏文档里「放大阅读」和「保留原版式」看起来一样，纯双栏文档里「智能混合」接近「放大阅读」，界面卡片说明里已注明。目标设备可切换手机和平板；「重排文字」下可调字号缩放、原稿最多识别几栏（1 / 2 / 4）和去白边。

**分栏裁切：无损矢量。** 用 pdf-lib 做裁切而不栅格化：文字仍可选中，颜色和清晰度不变，内部链接和书签会重新映射到对应分栏。可手动拖红线或自动识别栏线，预设 2 / 3 / 4 栏和 2×2（行列最多 12），支持接缝重叠（pt）和保留整页页码（如 `1, 8-9`）。**奇偶页分开设置**让奇数页和偶数页各有独立的栏数、行数、裁切线和阅读顺序；**指定页码**能在同一份 PDF 里混排不同网格（如默认 3 栏，第 `5, 8-10` 页改成 4 栏）。阅读顺序支持从左到右、从右到左和自定义，多行时每个分块都能单独拖；**裁切预览**按最终输出顺序翻页，确认后再下载。

**PDF 转 HTML：可离线滚动的网页。** 页面转成 AVIF（默认）、WebP 或 JPEG，宽度 800 / 1200 / 1600 px 或自定义，质量有「更小体积 40 / 均衡 50 / 更清晰 65」预设，也能手填 1–100。可导出单个自包含 HTML，或含 `index.html` 和 `images/` 的 ZIP（避免 Base64 约 33% 的体积膨胀）。可先指定「导出页范围」（例如 10–20）试导出，比较画质和体积。结果从第 1 页重新编号，目录只链接到已导出的页。下载的单文件 HTML 或 ZIP 阅读器可离线切换 19 种工具栏语言，不改变 PDF 页面或书签标题。转换或裁切后点「导出为 HTML…」可直接复用处理后的 PDF，无需重新上传，结果会显示相对输入文件的体积变化。性能足够的桌面设备会启用两个 AVIF Worker，9 页样本的等待时间从 4.46 秒降到 2.88 秒，输出逐字节一致；实测数据见 [AVIF 实测记录](docs/avif-benchmark.md)。 离线阅读器支持原图（默认）、深色和深色灰阶，仅改变屏幕显示，打印仍保留原色。可以直接跳页，切换适合宽度或原始大小；浏览器允许使用本地存储时，从原路径重新打开文件时会从上次读到的页继续；改名、移动或另存副本后，进度独立记录。

三个工具都支持多选或拖入多个 PDF 批量处理。同批文件使用同一组设置；分栏时可用首个文件预览切线。浏览器逐个处理，个别文件失败不影响后续，取消后仍可下载已完成的结果。可逐个下载，也可以打包为一个 ZIP。支持系统保存窗口的浏览器会把 ZIP 直接写入磁盘；其他浏览器先在内存中打包。文件不会上传。

## 快速开始

1. 打开 <https://pdf.newzone.top/zh/>（根路径会按浏览器语言跳转，也可从右上角切换 19 种语言，如 `/en/`、`/ja/`、`/de/`、`/ar/`）。
2. 把 PDF 拖进页面。
3. 选择工具：
   - **自动适配**：论文、报告和纯文字文档先从这里试，默认「放大阅读」。
   - **分栏裁切**：多栏网格、三折页宣传册。
   - **PDF 转 HTML**：想要离线滚动网页时用。
4. 预览结果并下载。转换或裁切完成后，点「导出为 HTML…」可以直接把结果交给 HTML 导出。

## 使用说明

**首次运行。**「自动适配」会下载约 36 MB 引擎（含 CJK 字体），有实时字节进度和取消按钮；之后存在 IndexedDB 里按 ETag 校验更新，再次打开不用重下。「分栏裁切」和「PDF 转 HTML」不需要 k2pdfopt 引擎。

**封面在最右栏的三折页。** 选「分栏裁切」→ **3 栏**，打开**奇偶页分开设置**；奇数页选**自定义**，把 C 拖到 A 前面（C → A → B），偶数页保持从左到右（A → B → C）。翻到对应页面后直接拖动裁切线。

**同一份 PDF 混排多种网格。** 先设 3 栏，点**指定页码**输入原 PDF 页码（如 `5` 或 `5, 8-10`），再把这几页改成 4 栏；想每两栏一起读就改成 2 栏。优先级：保留整页 > 指定页码 > 奇偶页 > 默认方案。

浏览器会记住上次使用的工具、排版、设备和导出选项。换 PDF 时会重置裁切线、指定页码和保留整页的页码；PDF 内容和文件名不会保存。

## 限制

- **整页满宽的密集单栏文档**无法「既保留版面又把字变大」。信息密度决定了只能二选一：「保留原版式」字小，「重排文字」会打散版面。「智能混合」只对有文字层的电子版 PDF 有效，扫描件会退回「放大阅读」；OCR 暂未实现。
- **不做表格和公式的语义重构。** 工具只负责放大和裁切，不会把宽表格重排成手机竖版表格。那需要 Adobe Liquid Mode 或 MinerU 一类的 AI 版面模型和后端上传，与本地处理冲突。
- **PDF 转 HTML 的页面是图片。** 正文不能搜索或复制，AVIF 编码较慢，纯文字或矢量 PDF 转换后可能变大。
- **分栏裁切拆不开跨裁切线的内容**（通栏标题、大图、表格可能被切开），每种页面网格需要单独设方案；扫描件自动识别栏线可能不准。
- **引擎约 36 MB**，弱网下首次「自动适配」需要等一次；设备预设的像素和 DPI 仍需按真机校准（见 `src/engine/flags.ts` 的 `DEVICES`）。

## 从源码构建

```bash
bash scripts/fetch-src.sh          # 拉取 k2pdfopt v2.55 + MuPDF 1.23.7 源码
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # 单元测试 + 引擎集成测试
npm run build:pages && npx vite preview
```

> 视觉令牌集中在 `DESIGN.md`，`npm run audit:design` 会校验各处取值是否一致。不要用 `npm run dev` 预览，Vite dev 不允许从源码 `import()` `publicDir` 里的引擎。部署、架构和 `convertPdf` API 见 [docs/development.md](docs/development.md)。

## 许可与致谢

本项目以 **AGPL-3.0** 发布，因为分发的 `.wasm` 内含 [MuPDF](https://mupdf.com/)（**AGPL-3.0** 或商业授权）与 [k2pdfopt](https://www.willus.com/k2pdfopt/)（**GPL-3.0**），二者的 copyleft 约束整个分发，完整文本见 [`LICENSE`](LICENSE)。感谢 willus.com 的 k2pdfopt 与 Artifex 的 MuPDF。**分栏裁切**的交互思路借鉴自 [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor)（`pdfcolumnsplitter.html`，MIT），也感谢 mrfragger 在 [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) 中细致的测试和反馈。

## 关于 365 开源计划

[365 开源计划](https://github.com/rockbenben/365opensource) 的第 **#017** 个项目——一个人 + AI，一年 300+ 个开源项目。

[提交你的需求 →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
