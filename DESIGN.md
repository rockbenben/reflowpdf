---
version: 2.0.0
name: ReflowPDF
description: >
  Design contract for the ReflowPDF browser workbench ("Reading Workbench" direction).
  antd 6 is the interaction and accessibility substrate; the visual identity comes
  from the token set in sandbox/theme.ts plus the bespoke layer in sandbox/design.css.
fonts:
  display: "'Space Grotesk', 'Inter', system-ui, sans-serif"
  body: "'Inter', system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif"
  mono: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', monospace"
colors:
  # Confirmed: each value appears in BOTH sandbox/theme.ts (antd token) and the
  # `:root` block of sandbox/design.css as the same literal.
  primary: "#1664C0" # lens blue — antd colorPrimary / colorInfo / colorLink
  on-primary: "#FFFFFF" # primary button label, active segmented pill
  ink: "#111820" # graphite — antd colorText / colorTextBase
  ink-secondary: "#475460" # lede and mode description text
  ink-muted: "#5F6B76" # captions and secondary hints — AA-safe on bg and surface
  canvas: "#F5F7FA" # page background — antd colorBgLayout
  surface: "#FFFFFF" # workbench card & mode cards — antd colorBgContainer / colorBgElevated
  surface-subtle: "#EEF2F6" # recessed light-table stage & segmented tab track
  hairline: "#DCE3EA" # 1px structural borders — antd colorBorder
  hairline-soft: "#EAEFF4" # inner dividers — antd colorBorderSecondary
  primary-soft: "#EBF3FC" # active mode card fill, active file bar, badge fill
  accent: "#C8372D" # reticle vermilion — antd colorError, cut lines
  success: "#157347" # local-processing shield & completion icon
  success-soft: "#ECFDF3" # success message background
typography:
  display-lg:
    fontFamily: display
    fontSize: 42px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.03em
  heading-md:
    fontFamily: display
    fontSize: 19px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.28px
  title-sm:
    fontFamily: display
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: body
    fontSize: 15.5px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: body
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0px
  body-control:
    fontFamily: display
    fontSize: 14.5px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: body
    fontSize: 13.5px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  caption-md:
    fontFamily: mono
    fontSize: 12px
    fontWeight: 500
    lineHeight: 17px
    letterSpacing: 0px
  caption-xs:
    fontFamily: mono
    fontSize: 10.5px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  button-lg:
    fontFamily: display
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.16px
rounded:
  sm: 8px # Segmented borderRadiusSM and small marks
  md: 10px # antd borderRadius — interactive controls, callouts, inputs
  lg: 14px # antd borderRadiusLG
  xl: 18px # workbench panel shell
  hero: 20px
  full: 9999px # pills and grip handles
spacing:
  page-gutter: 28px
  panel-padding: 30px
  content-max-width: 1060px
components:
  button-primary:
    typography: button-lg
    height: 52px
    rounded: md
    backgroundColor: primary
    textColor: on-primary
  segmented-option:
    typography: body-control
    height: 42px
    rounded: md
    backgroundColor: canvas
    textColor: ink
  drop-zone:
    typography: display-lg
    rounded: hero
    backgroundColor: primary-soft
    textColor: ink
  panel:
    rounded: xl
    backgroundColor: surface
    paddingInline: 30px
---

# ReflowPDF design contract

## Overview

ReflowPDF enlarges, reflows, and splits wide desktop PDFs for comfortable phone
reading, entirely in the browser. The upload area pairs a document with its
phone layout. Selecting a file replaces that illustration with the file bar.
The three tabs keep their position relative to the file and expose the settings
for one conversion method at a time.

The converter lives in `src/ui/PdfToMobile.tsx`. The shell supplies the
localized upload heading and the illustration in `sandbox/reading.svg`.
The layout choices use the diagrams in `src/ui/ModeDiagram.tsx`.

## Colors

Use primary blue for actions, the selected layout, the active tab and keyboard
focus. Reserve red in the controls for errors and interactive cut lines.
Green marks local processing and successful conversion.

All informative text pairs clear WCAG 2.1 AA (**>= 4.5:1** on both `surface` and
`canvas`), including `--muted` (`#5F6B76`).

## Typography

Use Space Grotesk for headlines and controls, Inter for descriptions and
JetBrains Mono for file sizes and page numbers. Chinese text falls back to
PingFang SC or Microsoft YaHei.

## Layout and responsiveness

- Centre the workbench in a column up to 1060px wide.
- Below 780px of converter width, arrange the four layout choices in two rows.
- Below 700px of converter width, centre the artwork above the upload controls.
- At viewport widths up to 720px, move the local processing notice below the
  file picker. Hide tab subtitles at 600px and below.
- On coarse-pointer touch screens (`pointer: coarse`), interactive cut lines expand
  their hit area to 32px without changing their 2px visual stroke.

## Do's and Don'ts

- **Do** keep `sandbox/theme.ts`, the `:root` block of `sandbox/design.css`, and
  `docs/og-card.html` byte-identical for shared palette values (`npm run audit:design`).
- **Do** keep every user-visible string in the locale dictionaries in `src/locales/`.
- **Don't** inline static colours, radii, or dimensions in TSX `style` props.
- **Don't** remove `:focus-visible` outlines or `prefers-reduced-motion` guards.

## Browser check

Start the development server with `npm run dev`. In another terminal, run
`node test/workbench-check.mjs` to check saved settings, keyboard upload,
PDF download and narrow layouts in Chrome. Pass the server URL as the first
argument to check a preview build. The conversion check requires the local
engine in `dist/`.
