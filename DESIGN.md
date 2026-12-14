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
  success: "#157347" # local-processing trust dot & completion icon
  success-soft: "#ECFDF3" # local-processing trust pill background
typography:
  display-lg:
    fontFamily: display
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.72px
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
  lg: 14px # antd borderRadiusLG — drop zone, mode cards, result card
  xl: 18px # workbench panel shell
  full: 9999px # pills and grip handles
spacing:
  page-gutter: 28px
  panel-padding: 28px
  content-max-width: 960px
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
    typography: title-sm
    rounded: lg
    backgroundColor: canvas
    textColor: ink
  panel:
    rounded: xl
    backgroundColor: surface
    padding: 28px
---

# ReflowPDF design contract

## Overview

ReflowPDF enlarges, reflows, and splits wide desktop PDFs for comfortable phone
reading, entirely in the browser. The visual direction is **"Reading Workbench"**:
a calm, studio-grade utility centred on a 960px single-column workbench so the
upload zone and visual mode selector sit above the fold on first load.

The converter is a reusable component (`src/ui/PdfToMobile.tsx`) with its own
string dictionary (`src/ui/messages.ts`) and inline schematics
(`src/ui/ModeDiagram.tsx`); the demo shell around it lives in `sandbox/`. antd 6
supplies every interactive control and its accessibility behaviour.

## Colors

`primary` (`#1664C0`) is the only action colour: primary CTA, selected mode card
border and tint, active tab indicator, and focus rings. `accent` (`#C8372D`) is
strictly reserved for error surfaces and the interactive column-split cut lines.
`success` (`#157347`) marks the local-processing trust pill and completion badge.

All informative text pairs clear WCAG 2.1 AA (**>= 4.5:1** on both `surface` and
`canvas`), including `--muted` (`#5F6B76`).

## Typography

Three families: `display` (Space Grotesk) for headlines, card titles, and button
labels; `body` (Inter + PingFang SC / Microsoft YaHei) for descriptions and prose;
`mono` (JetBrains Mono) for file sizes, page numbers, and compact badges.

## Layout & Responsiveness

- Centred `960px` column (`padding-inline: clamp(16px, 4vw, 28px)`).
- `.rp-converter` declares `container: converter / inline-size`; the 4-card mode
  grid switches from 4 columns to 2×2 below `620px`.
- On phones (`<= 600px`), the header trust pill and secondary tab subtitles step
  back so the brand mark, language toggle, and top-level mode tabs stay clean and
  overflow-free.
- On coarse-pointer touch screens (`pointer: coarse`), interactive cut lines expand
  their hit area to 32px without changing their 2px visual stroke.

## Do's and Don'ts

- **Do** keep `sandbox/theme.ts`, the `:root` block of `sandbox/design.css`, and
  `docs/og-card.html` byte-identical for shared palette values (`npm run audit:design`).
- **Do** keep every user-visible string in `src/ui/messages.ts` (`zh` and `en`).
- **Don't** inline static colours, radii, or dimensions in TSX `style` props.
- **Don't** remove `:focus-visible` outlines or `prefers-reduced-motion` guards.
