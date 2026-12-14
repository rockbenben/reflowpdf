/** UI strings for PdfToMobile. zh is the default; en mirrors the same keys. */
export type MsgKey =
  | "title"
  | "subtitle"
  | "privacy"
  | "dragHint"
  | "dragHintSub"
  | "convert"
  | "convertTablet"
  | "panelTag"
  | "previewTitle"
  | "converting"
  | "loadingEngine"
  | "engineReadyFromCache"
  | "cancel"
  | "cancelled"
  | "layout"
  | "layoutMagnify"
  | "layoutPreserve"
  | "layoutReflow"
  | "layoutHybrid"
  | "layoutSplit"
  | "tabAuto"
  | "tabSplitTag"
  | "descMagnify"
  | "descHybrid"
  | "descPreserve"
  | "descReflow"
  | "descSplit"
  | "layoutComplexNote"
  | "noticeNoTextLayer"
  | "advanced"
  | "device"
  | "devicePhone"
  | "deviceTablet"
  | "columns"
  | "colAuto"
  | "col1"
  | "col2"
  | "col3"
  | "col4"
  | "fontScale"
  | "trimMargins"
  | "download"
  | "downloadTablet"
  | "resultTitle"
  | "footerNote"
  | "errEncrypted"
  | "errGeneric"
  | "errNoFile"
  | "errTooLarge"
  | "errNotPdf"
  | "errEngine"
  | "settingsChanged"
  | "settingsChangedBusy"
  | "splitColumns"
  | "splitRows"
  | "splitOverlap"
  | "splitSkipPages"
  | "splitSkipPlaceholder"
  | "splitSkipInvalid"
  | "splitRtl"
  | "splitOddCover"
  | "splitDragHint"
  | "splitPrev"
  | "splitNext"
  | "splitAutoDetect"
  | "splitAutoDetectNone"
  | "splitResetLines"
  | "splitConvert"
  | "splitDownload"
  | "splitAdvanced"
  | "splitPreviewUnavailable"
  | "tabAutoSub"
  | "tabSplitSub"
  | "modeTagMagnify"
  | "modeTagHybrid"
  | "modeTagPreserve"
  | "modeTagReflow"
  | "recommended"
  | "replaceFile"
  | "removeFile"
  | "openPreview"
  | "splitPresets"
  | "splitPreset2"
  | "splitPreset3"
  | "splitPreset4"
  | "splitPreset2x2"
  | "splitEmptyHint"
  | "splitSkippedBanner"
  | "autoEngineNote";

export type Messages = Record<MsgKey, string>;

export const zh: Messages = {
  title: "PDF 转手机版",
  subtitle: "把电脑版式的 PDF 放大 / 重排成适合手机竖屏阅读的版式",
  privacy: "文件不上传，全部在你的浏览器本地处理。",
  dragHint: "点击或拖拽 PDF 到此处",
  dragHintSub: "支持多栏论文、报告、三折页与扫描件，全部在浏览器本地处理",
  convert: "转换为手机版",
  convertTablet: "转换为平板版",
  panelTag: "转换",
  previewTitle: "手机版预览",
  converting: "转换中",
  loadingEngine: "正在下载引擎（只有第一次需要）",
  engineReadyFromCache: "引擎已就绪（本机缓存）",
  cancel: "取消",
  cancelled: "已取消，没有生成文件。",
  layout: "排版方式",
  layoutMagnify: "放大阅读",
  layoutPreserve: "保留原版式",
  layoutReflow: "重排文字",
  layoutHybrid: "智能混合",
  layoutSplit: "分栏裁切",
  tabAuto: "自动适配",
  tabSplitTag: "免引擎",
  // Per-mode descriptions — only the selected mode's line is shown.
  descMagnify:
    "保留原图文与颜色，自动识别栏目、每栏放大成一页，图 / 表 / 公式整块放大、不打散、阅读顺序不变。多栏论文效果最好；整页满宽单栏只贴合宽度、字不明显变大。",
  descHybrid:
    "逐页拆分：双栏区块保矢量放大、全宽区块（标题 / 摘要）转大字。最适合「全宽标题压双栏正文」这类页内混合的论文；整页纯单栏时等同「重排文字」。仅电子版 PDF，扫描件自动退回「放大阅读」。",
  descPreserve:
    "一页对一页，整页缩到手机宽，矢量 + 彩色、最忠实——但字偏小。适合在手机上忠实预览原版面。",
  descReflow:
    "把文字重排成单栏大字，字最大、最好读；但会栅格化、丢色、体积偏大，并打散版面，复杂表格 / 双栏可能变乱。仅适合纯文字长文。",
  descSplit:
    "纯矢量无损切分（不下载 36MB 引擎，秒级完成）：自定义列数 / 行数，拖动红线精确对齐不等宽栏位与白边，保留可选文字、颜色、超链接与书签。专治 3 栏 / 4 栏排版与三折页手册。",
  layoutComplexNote:
    "提示：本工具是「放大」而非「重排」表格 / 公式——宽表格不会被重排成手机竖版；全程本地、文件不上传。",
  noticeNoTextLayer: "此文档无文字层（可能是扫描件），没有文字可重排，已按「放大阅读」处理。",
  advanced: "高级选项",
  device: "目标设备",
  devicePhone: "手机（竖屏）",
  deviceTablet: "平板",
  columns: "分栏",
  colAuto: "自动检测",
  col1: "强制单栏",
  col2: "强制双栏",
  col3: "强制三栏",
  col4: "强制四栏",
  fontScale: "字号缩放",
  trimMargins: "去除白边",
  download: "下载手机版 PDF",
  downloadTablet: "下载平板版 PDF",
  resultTitle: "转换完成",
  footerNote: "纯浏览器本地转换，文件不上传 · 引擎 k2pdfopt(WASM)",
  errEncrypted: "这个 PDF 已加密，请先解除密码再试。",
  errGeneric: "转换失败，请换一个文件或稍后重试。",
  errNoFile: "请先选择一个 PDF 文件。",
  errTooLarge: "文件太大，可能超出浏览器内存。请用更小的 PDF（建议 < 100MB）。",
  errNotPdf: "这个文件不是 PDF，无法转换。请换一个 PDF 文件。",
  errEngine: "引擎下载失败，请检查网络后重试。你的文件没有问题。",
  settingsChanged: "设置已更改，请重新转换。",
  settingsChangedBusy: "设置已更改，已取消上次转换。请重新转换。",
  splitColumns: "列数",
  splitRows: "行数",
  splitOverlap: "重叠 (pt)",
  splitSkipPages: "跳过页码",
  splitSkipPlaceholder: "如 1, 8-9",
  splitSkipInvalid: "页码格式有误，请使用如 1, 8-9 的正整数或范围",
  splitRtl: "从右到左",
  splitOddCover: "奇数页末栏优先（折页封面）",
  splitDragHint: "拖动红线对齐栏位；将最外侧红线向内拉可裁掉白边。",
  splitPrev: "上一页",
  splitNext: "下一页",
  splitAutoDetect: "自动识别栏线",
  splitAutoDetectNone: "当前页未检测到明显多栏缝隙，请手动调整红线。",
  splitResetLines: "重置等分线",
  splitConvert: "裁切并生成 PDF",
  splitDownload: "下载分栏版 PDF",
  splitAdvanced: "更多裁切选项（重叠 / 跳页 / 折页顺序）",
  splitPreviewUnavailable: "当前环境无法渲染页面预览，仍可直接按配置裁切。",
  tabAutoSub: "自动识别栏位与文字",
  tabSplitSub: "拖线对齐，无损矢量切分",
  modeTagMagnify: "多栏论文首选",
  modeTagHybrid: "标题+双栏混排",
  modeTagPreserve: "整页忠实缩放",
  modeTagReflow: "纯文字大字",
  recommended: "推荐",
  replaceFile: "更换文件",
  removeFile: "移除",
  openPreview: "新窗口打开",
  splitPresets: "常用分栏",
  splitPreset2: "2 栏",
  splitPreset3: "3 栏",
  splitPreset4: "4 栏",
  splitPreset2x2: "2×2",
  splitEmptyHint: "选择 PDF 后，可直接在真实页面上拖动红线对齐栏位与白边",
  splitSkippedBanner: "本页已跳过裁切，保持原样输出",
  autoEngineNote: "仅首次点击「自动适配」转换时下载本地引擎并缓存，之后直接读本机缓存；「分栏裁切」完全免下载引擎。",
};

export const en: Messages = {
  title: "PDF to Mobile",
  subtitle: "Enlarge / reflow a desktop-layout PDF into a phone-friendly portrait layout",
  privacy: "Files never leave your device — everything runs locally in your browser.",
  dragHint: "Click or drag a PDF here",
  dragHintSub:
    "Works with multi-column papers, reports, brochures and scans — processed locally",
  convert: "Convert for mobile",
  convertTablet: "Convert for tablet",
  panelTag: "CONVERT",
  previewTitle: "Mobile preview",
  converting: "Converting",
  loadingEngine: "Downloading the engine (needed only on the first run)",
  engineReadyFromCache: "Engine ready from this device's cache",
  cancel: "Cancel",
  cancelled: "Cancelled — no file was produced.",
  layout: "Layout",
  layoutMagnify: "Magnify",
  layoutPreserve: "Preserve layout",
  layoutReflow: "Reflow text",
  layoutHybrid: "Smart hybrid",
  layoutSplit: "Column split",
  tabAuto: "Auto reflow",
  tabSplitTag: "Instant",
  // Per-mode descriptions — only the selected mode's line is shown.
  descMagnify:
    "Keeps the original text, colors and figures; auto-detects columns and enlarges each onto its own page — figures, tables and equations stay intact, reading order preserved. Best for multi-column papers; a full-width single-column page only fits to width (text isn't enlarged).",
  descHybrid:
    "Per-page split: two-column regions stay as magnified vector, full-width regions (title/abstract) become big text. Best for pages that mix a full-width heading with a two-column body; a purely single-column page falls back to Reflow. Born-digital PDFs only; scans fall back to Magnify.",
  descPreserve:
    "One page each, the whole page scaled to phone width — vector + color, most faithful, but text stays small. Best for a faithful on-phone preview.",
  descReflow:
    "Reflows text into one big-text column — biggest and most readable, but rasterizes, drops color and produces larger files; it breaks the layout and can garble complex tables or two-column text. Plain prose only.",
  descSplit:
    "Lossless vector split (no 36MB engine download, instant): choose columns/rows and drag cut lines to fit uneven columns or trim margins — keeps selectable text, colors, links and bookmarks. Ideal for 3/4-column PDFs and tri-fold brochures.",
  layoutComplexNote:
    "Note: this tool magnifies rather than re-typesetting — wide tables/equations aren't rebuilt into a mobile layout — and your file is never uploaded.",
  noticeNoTextLayer: "No text layer (likely a scan) — there is nothing to re-flow, so it was processed as ‘Magnify’.",
  advanced: "Advanced options",
  device: "Target device",
  devicePhone: "Phone (portrait)",
  deviceTablet: "Tablet",
  columns: "Columns",
  colAuto: "Auto-detect",
  col1: "Force single column",
  col2: "Force two columns",
  col3: "Force 3 columns",
  col4: "Force 4 columns",
  fontScale: "Font scale",
  trimMargins: "Trim white margins",
  download: "Download mobile PDF",
  downloadTablet: "Download tablet PDF",
  resultTitle: "Done",
  footerNote: "100% in-browser conversion, nothing uploaded · engine: k2pdfopt (WASM)",
  errEncrypted: "This PDF is encrypted — please remove the password and try again.",
  errGeneric: "Conversion failed. Try another file or again later.",
  errNoFile: "Please choose a PDF file first.",
  errTooLarge: "File is too large and may exceed browser memory. Try a smaller PDF (< 100MB).",
  errNotPdf: "That file isn't a PDF, so it can't be converted. Please choose a PDF file.",
  errEngine: "Couldn't load the conversion engine — check your connection and try again. Your file is fine.",
  settingsChanged: "Settings changed — convert again.",
  settingsChangedBusy: "Settings changed — the previous conversion was cancelled. Convert again.",
  splitColumns: "Columns",
  splitRows: "Rows",
  splitOverlap: "Overlap (pt)",
  splitSkipPages: "Don't split pages",
  splitSkipPlaceholder: "e.g. 1, 8-9",
  splitSkipInvalid: "Invalid page range — use positive numbers or ranges like 1, 8-9",
  splitRtl: "Right to left",
  splitOddCover: "Odd pages: last column first",
  splitDragHint: "Drag the red lines to fit the columns. Drag outer lines inward to trim margins.",
  splitPrev: "Previous",
  splitNext: "Next",
  splitAutoDetect: "Auto-detect gutters",
  splitAutoDetectNone: "No clear column gutters found on this page — adjust the lines manually.",
  splitResetLines: "Reset lines",
  splitConvert: "Split into 1-column PDF",
  splitDownload: "Download split PDF",
  splitAdvanced: "More split options (overlap / skip / order)",
  splitPreviewUnavailable: "Preview unavailable in this environment — you can still split using the settings above.",
  tabAutoSub: "Auto-detect columns & text",
  tabSplitSub: "Drag cut lines, lossless vector",
  modeTagMagnify: "Best for papers",
  modeTagHybrid: "Mixed layouts",
  modeTagPreserve: "Faithful scale",
  modeTagReflow: "Big prose text",
  recommended: "Best",
  replaceFile: "Replace",
  removeFile: "Remove",
  openPreview: "Open in tab",
  splitPresets: "Presets",
  splitPreset2: "2 cols",
  splitPreset3: "3 cols",
  splitPreset4: "4 cols",
  splitPreset2x2: "2×2",
  splitEmptyHint: "Choose a PDF to drag cut lines directly on your actual pages",
  splitSkippedBanner: "Skipped — kept as original",
  autoEngineNote: "The local engine downloads only on your first Auto reflow run and stays cached; Column split needs no engine download.",
};
