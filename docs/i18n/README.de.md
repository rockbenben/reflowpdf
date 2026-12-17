# ReflowPDF

> PDFs bequem auf dem Smartphone lesen — vergrößern, Spalten schneiden oder als Offline-HTML exportieren, alles im Browser.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Ausprobieren](https://pdf.newzone.top/de/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · **Deutsch** · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![ReflowPDF-Arbeitsfläche: Auto-Anpassung, Spaltenschnitt und PDF zu HTML](../../docs/screenshot-en.png)

ReflowPDF macht aus einem PDF, dessen Text auf dem Smartphone zu klein ist, eines, das man wirklich lesen kann. Drei Werkzeuge teilen sich eine Arbeitsfläche — **Auto-Anpassung**, **Spaltenschnitt** und **PDF zu HTML** — und die Datei verlässt nie den Browser; die Engine ist [k2pdfopt](https://www.willus.com/k2pdfopt/), kompiliert zu WebAssembly.

- **Spaltenbewusste Anpassung statt reinem Zoom** — **Auto-Anpassung** erkennt Spalten und Bereiche, behält Farben und Vektoren, und **Smart-Hybrid** fließt vollbreite Überschriften und Abstracts zu großem Text um (nur digitale PDFs).
- **Verlustfreier Spaltenschnitt** — schneidet mit pdf-lib statt zu rastern: Text bleibt auswählbar, Links und Lesezeichen werden auf das richtige Teilstück umgehängt; gerade/ungerade Seiten getrennt, Seitenbereiche und eigene Lesereihenfolge inklusive.
- **Offline-HTML-Leser** — **PDF zu HTML** exportiert AVIF- / WebP- / JPEG-Seiten mit einem verschachtelten Lesezeichen-Inhaltsverzeichnis, als einzelne Datei oder ZIP.
- **Standardmäßig lokal** — k2pdfopt und MuPDF laufen als WebAssembly in einem Web Worker; kein Upload, kein Konto, kein Backend, und die ~36 MB große Engine (inkl. CJK-Schriften) wird nach dem ersten Lauf zwischengespeichert.
- **Kostenlos und Open Source** — AGPL-3.0, 19 Sprachen der Oberfläche, ohne Installation, in jedem aktuellen Desktop- oder Mobile-Browser.

## Unterstützung

| Bereich | Was Sie bekommen |
| --- | --- |
| Eingabe | Digitale PDFs mit Textebene (Paper, Berichte, Faltblätter, N×M-Layouts). Scans lassen sich vergrößern oder schneiden, **Text-Reflow** bräuchte aber OCR, die es noch nicht gibt. |
| Ausgabe | Smartphone- oder Tablet-PDF, verlustfreies Vektor-Schnitt-PDF oder Offline-HTML mit AVIF- / WebP- / JPEG-Bildern |
| Browser | Jeder aktuelle Desktop- oder Mobile-Browser. Auto-Anpassung lädt die ~36 MB große Engine einmal und legt sie in IndexedDB ab. |
| Wohin die Dateien gehen | Nirgendwohin — die Konvertierung läuft in einem Web Worker auf Ihrem Gerät. Kein Upload, kein Konto, kein Backend. |
| Sprachen der Oberfläche | 19, oben verlinkt; die Wurzel-URL erkennt die Browsersprache und merkt sich die letzte Wahl. |
| Lizenz | AGPL-3.0, weil das verteilte `.wasm` MuPDF (AGPL-3.0) und k2pdfopt (GPL-3.0) enthält. |

## Was es kann

**Auto-Anpassung — ein Klick, vier Layouts.**

| Layout | Wirkung | Ideal für |
| --- | --- | --- |
| **Vergrößern** (Standard) | Behält Farben und Vektoren; erkennt Spalten und Bereiche und legt jeden in Gerätebreite auf eine eigene Seite | mehrspaltige Paper und Berichte mit Abbildungen |
| **Smart-Hybrid** | Zweispaltige Bereiche bleiben Vektor und werden vergrößert; vollbreite Überschriften und Zusammenfassungen werden zu großem Text umgeflossen (nur digitale PDFs; Scans fallen auf Vergrößern zurück) | Seiten mit gemischt ein- und zweispaltigen Zonen |
| **Layout behalten** | Jede Originalseite → eine Seite auf Smartphone-Breite skaliert, Vektor und Farbe intakt | Vergleich mit dem Original, ganze Abbildungen ansehen |
| **Text-Reflow** | Fließt den Text in eine große einzelne Spalte um; rastert, verliert Farbe und kann komplexe Tabellen zerstören | Romane, Notizen und Fließtext |

Auf einspaltigen Seiten sehen **Vergrößern** und **Layout behalten** gleich aus; auf rein zweispaltigen Seiten kommt **Smart-Hybrid** an **Vergrößern** heran. Das Zielgerät wechselt zwischen Smartphone und Tablet; **Text-Reflow** bietet Schrift-Skalierung, maximal zu erkennende Spalten (1 / 2 / 4) und Weißrand-Zuschnitt.

**Spaltenschnitt — verlustfreier Vektor.** Schneidet mit pdf-lib statt zu rastern: Text bleibt auswählbar, Farben und Schärfe bleiben, interne Links und Lesezeichen werden auf das richtige Teilstück umgehängt. Rote Schnittlinien ziehen oder Spalten automatisch erkennen; Voreinstellungen für 2 / 3 / 4 Spalten und 2×2 (bis 12 Zeilen und Spalten), Überlappung in pt und ganz erhaltene Seiten (`1, 8-9`). **Gerade und ungerade Seiten getrennt einstellen** gibt jeder Seite ihre eigene Rasterung und Lesereihenfolge; **Seitenbereich** mischt Raster in einem PDF (standardmäßig 3 Spalten, 4 Spalten auf Seiten `5, 8-10`). Die Lesereihenfolge ist links nach rechts, rechts nach links oder eigene — Spalten oder bei mehreren Zeilen einzelne Teilstücke ziehen. Die **Vorschau** blättert vor dem Download in endgültiger Ausgabereihenfolge.

**PDF zu HTML — ein Offline-Leser mit Scrollen.** Seiten werden zu AVIF (Standard), WebP oder JPEG in 800 / 1200 / 1600 px oder beliebiger Breite, mit den Voreinstellungen **Klein** (40), **Ausgewogen** (50) und **Schärfer** (65) oder einem Wert von 1–100. Exportieren Sie eine eigenständige HTML-Datei oder ein ZIP mit `index.html` und `images/` (vermeidet die ~33 %, die Base64 den Bildern hinzufügt). PDF-Lesezeichen werden zu einem verschachtelten Inhaltsverzeichnis mit klickbaren Seitenzahlen. Nach Schnitt oder Reflow nutzt **Als HTML exportieren…** das bearbeitete PDF ohne erneuten Upload und zeigt die Größenänderung gegenüber dem Original. Auf leistungsfähigen Desktops laufen bis zu zwei AVIF-Worker: Bei 9 Seiten sank die Wartezeit von 4,46 s auf 2,88 s bei byte-identischer Ausgabe — siehe [AVIF-Messungen](../../docs/avif-benchmark.md).

## Schnellstart

1. Öffnen Sie <https://pdf.newzone.top/de/> — die Wurzel erkennt Ihre Sprache, oder wählen Sie sie im Menü oben rechts (19 Sprachen wie `/zh/`, `/ja/`, `/ar/`).
2. Ziehen Sie ein PDF in die Seite.
3. Wählen Sie ein Werkzeug:
   - **Auto-Anpassung** für Paper, Berichte und Prosa — beginnen Sie mit **Vergrößern**.
   - **Spaltenschnitt** für mehrspaltige Raster und dreiteilige Faltblätter.
   - **PDF zu HTML** für eine Offline-Seite mit Scrollen.
4. Ergebnis ansehen und herunterladen. Nach Auto-Anpassung oder Spaltenschnitt übergibt **Als HTML exportieren…** das Ergebnis direkt an den HTML-Export.

## Verwendung

**Erster Lauf.** Die Auto-Anpassung lädt die ~36 MB große Engine (inkl. CJK-Schriften) mit Byte-Fortschritt und Abbrechen-Knopf; danach liegt sie in IndexedDB und wird per ETag geprüft, sodass weitere Besuche sie nicht erneut laden. Spaltenschnitt und PDF zu HTML brauchen die k2pdfopt-Engine nicht.

**Dreiteiliges Faltblatt mit Titelseite rechts.** Wählen Sie **Spaltenschnitt** → **3 Spalten**, aktivieren Sie **Gerade und ungerade Seiten getrennt einstellen**, stellen Sie **Ungerade Seiten** auf **Eigene Reihenfolge** und ziehen C vor A (C → A → B); **Gerade Seiten** bleibt Links nach rechts (A → B → C). Zur gewünschten Seite blättern und die Schnittlinien ziehen.

**Mehrere Raster in einem PDF.** Mit 3 Spalten beginnen, **Seitenbereich** öffnen, Originalseiten eintragen (z. B. `5, 8-10`) und für diese Seiten 4 Spalten wählen — oder 2, um Spaltenpaare zusammen zu lesen. Priorität: ganze Seiten > Seitenbereich > gerade/ungerade > Standardlayout.

Der Browser merkt sich letztes Werkzeug, Layout, Gerät und Exportoptionen. Beim PDF-Wechsel werden Schnittlinien, Seitenbereiche und ganze Seiten zurückgesetzt; PDF-Inhalt und Dateinamen werden nie gespeichert.

## Einschränkungen

- **Layout und größerer Text lassen sich bei einer vollbreiten Spalte nicht vereinen.** Die Informationsdichte lässt nur zwei Wege: **Layout behalten** (kleiner Text) oder **Text-Reflow** (Layout bricht). **Smart-Hybrid** mildert das nur bei digitalen PDFs mit Textebene; Scans fallen auf **Vergrößern** zurück, OCR fehlt.
- **Keine semantische Rekonstruktion von Tabellen oder Formeln.** ReflowPDF vergrößert und schneidet; es setzt eine breite Tabelle nicht für Hochformat neu. Dafür bräuchte es ein KI-Layoutmodell (Adobe Liquid Mode / MinerU) plus Backend — im Widerspruch zur lokalen Verarbeitung.
- **PDF-zu-HTML-Seiten sind Bilder.** Text ist weder durchsuchbar noch kopierbar, AVIF kodiert langsam, und ein kleines Text- oder Vektor-PDF kann beim Rastern wachsen.
- **Spaltenschnitt trennt nichts, was über eine Schnittlinie läuft** (vollbreite Titel, Abbildungen, Tabellen können angeschnitten werden), und jedes Seitenraster braucht ein eigenes Layout; die automatische Erkennung bei Scans kann danebenliegen.
- **Die Engine ist ~36 MB** beim ersten Refow (inkl. base-14 und CJK-Schriften), und die Pixel-/DPI-Voreinstellungen müssen noch auf echten Geräten kalibriert werden (`DEVICES` in `src/engine/flags.ts`).

## Aus dem Quellcode bauen

```bash
bash scripts/fetch-src.sh          # k2pdfopt v2.55 + MuPDF 1.23.7 holen
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # Unit- + Engine-Integrationstests
npm run build:pages && npx vite preview
```

> Visuelle Tokens stehen in `DESIGN.md`; `npm run audit:design` prüft, ob die Kopien übereinstimmen. Nicht mit `npm run dev` ansehen — Vite dev kann die aus `publicDir` gelieferte Engine nicht per `import()` laden. Deployment, Architektur und die `convertPdf`-API stehen in [docs/development.md](../../docs/development.md).

## Lizenz und Danksagung

Veröffentlicht unter **AGPL-3.0**, weil das verteilte `.wasm` [MuPDF](https://mupdf.com/) (**AGPL-3.0** / kommerziell) und [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**) enthält; deren Copyleft gilt für die gesamte Distribution (Volltext in [`LICENSE`](../../LICENSE)). Danke an willus.com (k2pdfopt) und Artifex (MuPDF). **Spaltenschnitt** ist inspiriert von [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT); danke an mrfragger für die ausführlichen Tests und das Feedback in [Issue #2](https://github.com/rockbenben/reflowpdf/issues/2).

## Über den 365 Open Source Plan

Projekt **#017** des [365 Open Source Plan](https://github.com/rockbenben/365opensource) — eine Person + KI, über 300 Open-Source-Projekte in einem Jahr.

[Reiche deine Idee ein →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
