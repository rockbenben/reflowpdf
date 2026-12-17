# ReflowPDF

> 在浏览器本地把 PDF 放大 / 重排，方便手机阅读

[English](./README.en.md) · **简体中文**

[![Live Demo](https://img.shields.io/badge/demo-live-2563eb)](https://pdf.newzone.top/zh/)
[![Deploy](https://github.com/rockbenben/reflowpdf/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/rockbenben/reflowpdf/actions/workflows/deploy-pages.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](./LICENSE)
[![365 开源计划 #017](https://img.shields.io/badge/365%20%E5%BC%80%E6%BA%90%E8%AE%A1%E5%88%92-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

**[▶ 在线试用](https://pdf.newzone.top/zh/)** —— 打开即用，文件不上传

![ReflowPDF 截图](docs/screenshot.png)

把 PDF **放大 / 文字重排**成适合手机阅读的版式 —— **全部在浏览器本地完成，文件不上传**。引擎是 [k2pdfopt](https://www.willus.com/k2pdfopt/) 编译成 WebAssembly。

> **状态：** 可用的 demo（定位见下，非「保留版面」工具）

---

## 它能做什么 / 不能做什么(先说清楚)

ReflowPDF 解决的是「PDF 在手机上字太小、要不停缩放」的问题，做法是**放大 / 重排**，全程在浏览器本地、不上传。

**「复杂版面(多栏 / 图表 / 表格 / 公式)会被搞乱吗？阅读顺序保留吗?」** —— 最常被问的问题，先答：

- ✅ **多栏 / 图表 / 表格 / 公式**(论文等)→ 「放大阅读」与「智能混合」**保留阅读顺序**，把每个栏目、图表**当整块放大**，图 / 表 / 公式原样保留、**不打散也不压平**。
- ✅ **页内单双混合**(全宽标题 / 摘要 + 双栏正文)→ 「智能混合」双栏保矢量、全宽区块转大字。
- ✅ **纯文字长文**(报告、小说、说明)→ 「重排文字」排成单栏大字，手机直接读、不用缩放。
- ⚠️ **不做表格 / 公式的「语义重构」。** 本工具是**放大**而非重排版——不会把宽表格重新排成手机竖版表格。这类重构需要 AI 版面模型(Adobe Liquid Mode / MinerU 级，需后端 + 上传)，与本项目「纯本地、不上传」冲突。
- ⚠️ **单栏满宽的密集文档**，想「既保留版面又把字变大」做不到——信息密度的物理限制。要忠实版面用「保留原版式」(字不变大)，要最大字用「重排文字」(会打散版面)。
- ⚠️ **扫描件**(无文字层):「智能混合」自动退回「放大阅读」;「重排文字」需 OCR，当前不做。

## 五种排版模式

| 模式               | 效果                                                                                 | 阅读顺序 / 图表           | 适用                         |
| ------------------ | ------------------------------------------------------------------------------------ | ------------------------- | ---------------------------- |
| **放大阅读**(默认) | 保留颜色与矢量，自动识别栏目，每块放大成一页；单栏页退化为适配宽度                     | 保留；图表整块放大、不打散 | 多栏 / 带图表的论文          |
| **智能混合**       | 逐页切分:双栏区块保矢量放大、全宽区块(标题 / 摘要)转大字(仅电子版 PDF)               | 保留；双栏保矢量           | 页内单双混合的论文           |
| **分栏裁切**       | 自定义网格、拖线裁白边，按页码范围或奇偶页分别设置，按输出顺序预览       | 保留；100% 原矢量与书签链接 | 3 栏 / 4 栏排版、三折页手册  |
| **保留原版式**     | 整页适配手机宽度，一页对一页，矢量 + 彩色，但字偏小                                    | 保留                      | 忠实预览                     |
| **重排文字**       | 字最大、单栏好读，但会栅格化、丢色、打散版面，复杂表格可能变乱                         | 保留但打散版面            | 纯文字长文                   |

> 🔒 隐私：转换在浏览器里通过 WebAssembly 完成，PDF **不上传**任何服务器。

三折页的封面在最右栏时，选择 3 栏，打开「奇偶页分开设置」。在奇数页一行选择「自定义」，把 C 移到 A 前面，偶数页保持从左到右。两组的栏数、行数和阅读顺序可直接调整。选取 PDF 后，翻到对应页面即可拖动裁切线。关闭开关后恢复统一设置，再打开即可沿用两套顺序。

同一份 PDF 里有三栏和四栏页面时，可先设为 3 栏，再点「指定页码」，输入原 PDF 的页码（如 `5` 或 `5, 8-10`），点「添加」后改为 4 栏。若想每两栏一起阅读，可将这些页设为 2 栏。其余页面保持原设置。

浏览器会在本机记住上次使用的工具、排版和导出选项。换文件时会重置裁切线、指定页码和保留整页的页码。不会保存 PDF 内容或文件名。

## PDF 转 HTML

选择「PDF 转 HTML」即可生成可离线滚动阅读的网页。默认用 AVIF、宽度 1200 px、质量 50，也可改用 WebP 或 JPEG，自定义页面宽度和质量。开启「目录」后，书签旁会显示对应的输出页码，点击标题或页码即可跳转。

分栏或重排完成后，点击「导出为 HTML…」即可用生成的 PDF 继续操作，确认参数后再导出。可选更小体积（40）、均衡（50）、更清晰（65），也可手动调整。不同格式的质量数值不能直接比较。导出后可查看文件相对于本次输入 PDF 的体积变化。

- **单个 HTML 文件**内嵌所有图片，适合直接分享和预览。
- **ZIP** 包含 `index.html` 和 `images/`，解压后打开 `index.html`，或将两者一起部署。长文档可用此方式避免 Base64 增加体积。

页面逐页转成图片，保留原版式，正文无法搜索或复制。编码器按需加载，AVIF 耗时较长。实际体积取决于原稿和设置，纯文字 PDF 转换后可能变大。各档位的体积、耗时和画质对比见 [AVIF 实测记录](docs/avif-benchmark.md)。

感谢 [mrfragger](https://github.com/rockbenben/reflowpdf/issues/2#issuecomment-7765463444) 提出 AVIF 网页导出建议。

## 在线使用

打开 [Demo](https://pdf.newzone.top/zh/) → 拖入 PDF → 选模式 → 转换 → 下载。
首次转换要下载约 36MB 的引擎(含 CJK 字体，中文可显示)，下载过程显示实时字节进度、可中途取消；
引擎随后留在本机(浏览器 IndexedDB，按 ETag 校验更新)，再次打开不必重下。

## 本地开发与构建

```bash
# 1. 拉取 C 源码(k2pdfopt v2.55 + MuPDF 1.23.7 → vendor/,已 gitignore)
bash scripts/fetch-src.sh

# 2. Docker + Emscripten 编译引擎 → dist/k2pdfopt.{mjs,wasm}
#    首次会编译 MuPDF(数分钟,结果缓存在 docker volume k2pdfopt-build)
npm run build:wasm          # 需要 Docker 运行中

# 3. 测试
npm test                    # 单元测试(flags / convertPdf)
npm run test:engine         # 引擎集成测试(加载真实 wasm 跑 fixture)

# 4. 本地预览 demo
npm run build:pages && npx vite preview

# 5. 设计契约与素材
npm run audit:design        # 校验 theme.ts / design.css / og-card.html 三处调色板是否一致
npm run make:sample         # 用无头 Chrome 把 test/sample-paper.html 打成 README 截图用的中文双栏样张
```

> 视觉令牌集中在 **`DESIGN.md`**（颜色 / 字体 / 圆角 / 间距 / 阴影 / 组件规则），
> `sandbox/theme.ts`、`sandbox/design.css` 与 `docs/og-card.html` 都从它取值；
> `npm run audit:design` 会在三者取值不一致时直接失败。
> 重导 `docs/screenshot*.png` 需要真浏览器：起 preview、载入样张、转一次、截 `.rp-panelwrap`，
> 所以它不是纯脚本步骤；`docs/og-image.png` 则一条命令即可
> （`node <html-shot>/render.mjs docs/og-card.html docs/og-image.png --palette`）。

> ⚠️ **不要用 `npm run dev` 预览。** 引擎胶水 `dist/k2pdfopt.mjs` 经 `publicDir` 在根路径提供，
> Vite dev 不允许从源码 `import()` 一个 public 资源(会报 _"should not be imported from source code"_)。
> `build + preview` 与 GitHub Pages 部署都正常 —— 那时它只是被当普通文件 fetch。

## 部署到 GitHub Pages

仓库自带 `.github/workflows/deploy-pages.yml`。推到 GitHub 后，
**Settings → Pages → Source 选「GitHub Actions」** 即可。流程：
拉源码 → Docker+Emscripten 编译 wasm → `vite build`(相对 base，适配 `/<repo>/` 子路径)→ 发布。
页脚的 GitHub 链接由 CI 的 `GITHUB_REPOSITORY` 自动注入，无需手填。

另有 `.github/workflows/test.yml`：每次推送 / PR 跑 `npm run typecheck` + `npm test`，
不碰 wasm 工具链(单元测试注入假 worker)，所以和部署流水线各自独立。

### EdgeOne Pages

EdgeOne 可直接部署 `gh-pages` 分支的根目录。本地运行 `npm run build:pages` 时请先编译引擎，
再部署 `sandbox-dist/`。构建会将 WASM 拆成每片最多 20 MiB 的文件，Worker 下载后按序拼接。
原始 `dist/k2pdfopt.wasm` 保持不变。

如需使用 Blob 或 CDN，将配套的 `k2pdfopt.mjs` 和完整的 `k2pdfopt.wasm` 放在同一公开目录，
允许站点跨域读取，并为 `.mjs` 设置 JavaScript MIME 类型。将 GitHub Actions 仓库变量
`VITE_ENGINE_BASE_URL` 设为以 `/` 结尾的目录 URL 后重新构建，站点将不再打包本地引擎。

## 工作原理

`PDF 字节 → Web Worker 里的 k2pdfopt(WASM)→ 重排/放大后的 PDF 字节`，全程主线程不阻塞。
引擎与 UI 解耦，可单独复用。

```text
src/engine/   引擎:flags(选项→CLI 参数)· convertPdf(主线程 API)· worker/protocol(Worker)· engineBytes(引擎下载/本机缓存)· runNode(Node 测试)
              智能混合:segment(纯切分)· segmentPdf(pdf.js 抽坐标)· hybrid(编排)· pdfCompose(pdf-lib 合并)
              分栏裁切:columnSplit(pdf-lib 纯矢量 N×M 裁切、多栏缝隙自动检测、/Rotate 与书签/链接保留)
src/ui/       antd6 组件(主题 token 深度定制)+ ColumnSplitEditor(拖拽栏线编辑器)+ 多语言文案
sandbox/      浏览器 demo(Vite + GitHub Pages)
scripts/      fetch-src.sh · build.sh(宿主机)· in-docker.sh(容器内 emcc 构建)
wasm/         config.h(开关第三方库)· shim.c(字体桩函数)
test/         fixtures + 引擎集成/对比脚本 + README 样张(sample-paper.html)
docs/         截图 · OG 卡(og-card.html → og-image.png)
DESIGN.md     视觉令牌契约：颜色 / 字体 / 圆角 / 间距 / 阴影 / 组件规则
```

## API

```ts
import { convertPdf } from "./src/engine/convertPdf";

const out = await convertPdf(
  pdfBytes, // Uint8Array
  {
    layout: "magnify", // "magnify"(默认) | "hybrid" | "split" | "preserve" | "reflow"
    device: "phone", // "phone" | "tablet" | { width, height, dpi }
    onNotice: (code) => {}, // 非致命提示,如 "noTextLayerFallback"
    // 引擎字节进度:total 为 0 表示长度未知,source 区分新下载与本机缓存
    onEngineProgress: ({ loaded, total, source }) => {},
    signal: controller.signal, // 取消:终止 worker,promise 以 AbortError 拒绝
    // 以下仅 reflow 模式生效:
    columns: "auto", // 1 | 2 | 4 | "auto"
    fontScale: 1.0, // 字号倍数
    trimMargins: true,
    // 以下仅 split 模式生效:
    split: { columns: 3, rows: 1, columnOrder: [2, 0, 1] }, // 从左起编号 0、1、2，按 C → A → B 输出
    onProgress: ({ page, total }) => console.log(`${page}/${total}`),
  },
  {
    // worker 的创建方式因打包器而异,必须由调用方提供(见 sandbox/main.tsx)
    moduleUrl: new URL("k2pdfopt.mjs", document.baseURI).href,
    createWorker: () => new Worker(new URL("./engine/worker.ts", import.meta.url), { type: "module" }),
  },
);
```

## 已知限制 / 待办

- **保留版面 + 放大不可兼得**(整页满宽单栏):物理限制，非 bug。「智能混合」通过对全宽区块局部重排缓解了这点，但仅限**有文字层的电子版 PDF**；扫描件无文字层时自动退回「放大阅读」。
- **「智能混合」依赖 pdf.js + pdf-lib**:仅该模式**懒加载**(动态 `import()`)，不影响其余三模式的 worker 体积；不做表格/公式的语义重构(需 AI 版面模型 + 后端，与本地不上传冲突)。
- **引擎 wasm 体积约 36MB**(含 base-14 + CJK 字体 + ICC):首次转换需要下载它，弱网下这段等待无法避免；
  之后引擎存在本机(IndexedDB，按 ETag 校验更新)，重复访问不再下载。静态主机一般只做 gzip，而这个二进制压缩收效有限，
  所以省流量的出路是少下载，不是换压缩算法。
- **设备预设像素/DPI** 需对真机输出进一步校准(`src/engine/flags.ts` 的 `DEVICES`)。
- **CI 每次部署重编译 MuPDF**(无跨次缓存，约数分钟)；可按需改为提交预编译产物。
- zlib `gz*` 的 lseek/off_t 签名告警：非致命，仅影响读 gz 压缩输入(PDF 路径不走)。

## 许可与致谢

本项目以 **AGPL-3.0** 发布，因为发布的 `.wasm` 内含：

- [MuPDF](https://mupdf.com/) —— **AGPL-3.0**(或商业授权)
- [k2pdfopt](https://www.willus.com/k2pdfopt/)(willus.com) —— **GPL-3.0**

二者的强 copyleft 决定了整体分发受 AGPL-3.0 约束(完整文本见 [`LICENSE`](./LICENSE))。
感谢 willus.com 的 k2pdfopt 与 Artifex 的 MuPDF；「分栏裁切」模式的交互式裁剪思路借鉴自 [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor)（`pdfcolumnsplitter.html`，MIT）。

## 关于 365 开源计划

[365 开源计划](https://github.com/rockbenben/365opensource) 的第 **#017** 个项目——一个人 + AI，一年 300+ 个开源项目。[提交你的需求 →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
