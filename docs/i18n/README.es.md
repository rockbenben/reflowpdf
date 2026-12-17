# ReflowPDF

> Amplía, divide o convierte a HTML sin conexión un PDF para leerlo cómodamente en el móvil, todo en el navegador.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Pruébalo](https://pdf.newzone.top/es/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Mesa de trabajo de ReflowPDF: Reajuste automático, Dividir columnas y PDF a HTML](../../docs/screenshot-en.png)

ReflowPDF convierte un PDF cuyo texto es demasiado pequeño en el móvil en uno que se puede leer de verdad. Tres herramientas comparten una mesa de trabajo — **Reajuste automático**, **Dividir columnas** y **PDF a HTML** — y el archivo nunca sale de tu navegador; el motor es [k2pdfopt](https://www.willus.com/k2pdfopt/) compilado a WebAssembly.

- **Reajuste que entiende las columnas, no un simple zoom** — **Reajuste automático** detecta columnas y regiones, conserva color y vectores, y **Híbrido inteligente** reajusta titulares y resúmenes a todo lo ancho en letra grande (solo PDF digitales).
- **Dividir columnas sin pérdida** — corta con pdf-lib en lugar de rasterizar: el texto sigue siendo seleccionable y los enlaces y marcadores se reasignan al bloque correcto; incluye páginas pares e impares por separado, intervalos y orden de lectura personalizado.
- **Lector HTML sin conexión** — **PDF a HTML** exporta páginas AVIF / WebP / JPEG con un índice anidado de marcadores, en un solo archivo o en un ZIP.
- **Local por diseño** — k2pdfopt y MuPDF se ejecutan como WebAssembly en un Web Worker; sin subidas, cuentas ni servidor, y el motor de ~36 MB (fuentes CJK incluidas) queda en caché tras el primer uso.
- **Gratis y de código abierto** — AGPL-3.0, 19 idiomas de interfaz, sin instalación, en cualquier navegador actual de escritorio o móvil.

## Compatibilidad

| Aspecto | Qué obtienes |
| --- | --- |
| Entrada | PDF digitales con capa de texto (artículos, informes, folletos, maquetas N×M). Los escaneos se pueden ampliar o dividir, pero **Reajustar texto** necesitaría OCR, aún no implementado. |
| Salida | PDF para móvil o tableta, PDF dividido vectorial sin pérdida u página HTML sin conexión con imágenes AVIF / WebP / JPEG |
| Navegador | Cualquier navegador actual de escritorio o móvil. Reajuste automático descarga el motor de ~36 MB una vez y lo guarda en IndexedDB. |
| Dónde van los archivos | A ningún sitio: la conversión se ejecuta en un Web Worker en tu dispositivo. Sin subidas, cuentas ni servidor. |
| Idiomas de la interfaz | 19, enlazados arriba; la URL raíz detecta el idioma del navegador y recuerda la última elección. |
| Licencia | AGPL-3.0, porque el `.wasm` distribuido incluye MuPDF (AGPL-3.0) y k2pdfopt (GPL-3.0). |

## Qué hace

**Reajuste automático: un clic, cuatro diseños.**

| Diseño | Efecto | Ideal para |
| --- | --- | --- |
| **Ampliar** (por defecto) | Conserva color y vectores; detecta columnas y zonas y pone cada una en su propia página al ancho del dispositivo | artículos a varias columnas e informes con figuras |
| **Híbrido inteligente** | Las zonas a dos columnas quedan en vector ampliado; títulos y resúmenes a todo lo ancho se reajustan a letra grande (solo PDF digitales; los escaneos vuelven a Ampliar) | páginas que mezclan una y dos columnas |
| **Conservar diseño** | Cada página original → una página escalada al ancho del móvil, vector y color intactos | comparar con el original o ver figuras completas |
| **Reajustar texto** | Reajusta el cuerpo a una sola columna grande; rasteriza, pierde color y puede romper tablas complejas | novelas, apuntes y prosa |

En páginas de una columna, **Ampliar** y **Conservar diseño** se ven igual; en páginas de dos columnas puras, **Híbrido inteligente** se acerca a **Ampliar**. El dispositivo de destino alterna entre Móvil y Tableta; **Reajustar texto** permite ajustar escala de fuente, columnas máximas a detectar (1 / 2 / 4) y recorte de márgenes blancos.

**Dividir columnas: vectorial sin pérdida.** Corta con pdf-lib sin rasterizar: el texto sigue siendo seleccionable, los colores y la nitidez se conservan, y los enlaces internos y marcadores se reasignan al bloque correcto. Arrastra las líneas rojas o usa la detección automática de columnas; hay preajustes de 2 / 3 / 4 columnas y 2×2 (hasta 12 filas y columnas), solapamiento en pt y páginas que se dejan enteras (`1, 8-9`). **Separar páginas pares e impares** da a cada paridad su propia cuadrícula y orden de lectura; **Intervalo** mezcla cuadrículas en un PDF (3 columnas por defecto, 4 en las páginas `5, 8-10`). El orden de lectura es de izquierda a derecha, de derecha a izquierda o personalizado: arrastra columnas o bloques individuales en diseños de varias filas. **Vista previa** recorre las páginas en el orden final antes de descargar.

**PDF a HTML: un lector sin conexión con desplazamiento.** Cada página se convierte en AVIF (por defecto), WebP o JPEG a 800 / 1200 / 1600 px o cualquier ancho personalizado, con preajustes **Compacto** (40), **Equilibrado** (50) y **Más nítido** (65) o un valor de 1 a 100. Exporta un único HTML autocontenido o un ZIP con `index.html` e `images/` (evita el ~33 % que Base64 añade a las imágenes). Los marcadores del PDF se convierten en un índice anidado con números de página clicables. Tras un reajuste o una división, **Exportar como HTML…** reutiliza el PDF procesado sin volver a subirlo y muestra la diferencia de tamaño frente al original. En equipos de escritorio capaces se usan hasta dos workers AVIF: una muestra de 9 páginas pasó de 4,46 s a 2,88 s con salida idéntica byte a byte; consulta las [mediciones AVIF](../../docs/avif-benchmark.md).

## Inicio rápido

1. Abre <https://pdf.newzone.top/es/> — la raíz detecta tu idioma o elígelo en el menú superior derecho (19 idiomas, como `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Suelta un PDF en la página.
3. Elige una herramienta:
   - **Reajuste automático** para artículos, informes y prosa; empieza por **Ampliar**.
   - **Dividir columnas** para cuadrículas multicolumna y folletos trípticos.
   - **PDF a HTML** para una página sin conexión con desplazamiento.
4. Revisa el resultado y descarga. Tras Reajuste automático o Dividir columnas, **Exportar como HTML…** lleva el resultado directamente al exportador HTML.

## Uso

**Primer uso.** Reajuste automático descarga el motor de ~36 MB (fuentes CJK incluidas) con progreso en bytes y botón Cancelar; después queda en IndexedDB y se revalida con ETag, así que las siguientes visitas no lo vuelven a descargar. Dividir columnas y PDF a HTML no necesitan el motor k2pdfopt.

**Tríptico con la portada en la columna derecha.** Elige **Dividir columnas** → **3 cols**, activa **Separar páginas pares e impares**, en **Páginas impares** selecciona **Personalizado** y arrastra C delante de A (C → A → B); deja **Páginas pares** en De izquierda a derecha (A → B → C). Ve a la página y arrastra sus líneas de corte.

**Varias cuadrículas en un PDF.** Empieza con 3 columnas, abre **Intervalo**, escribe los números de página originales (p. ej. `5, 8-10`) y elige 4 columnas para esas páginas, o 2 para leer cada par de columnas. Prioridad: páginas enteras > intervalo > pares/impares > diseño por defecto.

El navegador recuerda la última herramienta, diseño, dispositivo y opciones de exportación. Al cambiar de PDF se reinician las líneas de corte, los intervalos y las páginas enteras; el contenido y el nombre del PDF nunca se guardan.

## Limitaciones

- **No se puede conservar el diseño _y_ agrandar el texto en una columna a todo lo ancho.** La densidad de información obliga a elegir: **Conservar diseño** (letra pequeña) o **Reajustar texto** (diseño roto). **Híbrido inteligente** solo ayuda en PDF digitales con capa de texto; los escaneos vuelven a **Ampliar** y no hay OCR.
- **Sin reconstrucción semántica de tablas ni ecuaciones.** ReflowPDF amplía y corta; no re-maqueta una tabla ancha para pantalla vertical. Eso exige un modelo de IA (clase Adobe Liquid Mode / MinerU) y un servidor, en conflicto con el procesamiento local.
- **Las páginas de PDF a HTML son imágenes.** El texto no se puede buscar ni copiar, AVIF tarda en codificar y un PDF pequeño de texto o vectores puede crecer al rasterizarse.
- **Dividir columnas no separa contenido que cruza un corte** (títulos, figuras o tablas a todo lo ancho pueden cortarse) y cada cuadrícula necesita su propio diseño; la detección automática en escaneos puede fallar.
- **El motor ocupa ~36 MB** en el primer Reajuste automático (base-14 y fuentes CJK incluidas), y los preajustes de píxeles/DPI aún necesitan calibración en móviles reales (`DEVICES` en `src/engine/flags.ts`).

## Compilar desde el código fuente

```bash
bash scripts/fetch-src.sh          # descarga k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # pruebas unitarias + de integración del motor
npm run build:pages && npx vite preview
```

> Los tokens visuales viven en `DESIGN.md`; `npm run audit:design` comprueba que las copias coincidan. No uses `npm run dev` para previsualizar: Vite dev no puede `import()` el motor servido desde `publicDir`. Despliegue, arquitectura y API `convertPdf` en [docs/development.md](../../docs/development.md).

## Licencia y créditos

Publicado bajo **AGPL-3.0** porque el `.wasm` distribuido incluye [MuPDF](https://mupdf.com/) (**AGPL-3.0** / comercial) y [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); su copyleft rige toda la distribución (texto completo en [`LICENSE`](../../LICENSE)). Gracias a willus.com (k2pdfopt) y Artifex (MuPDF). **Dividir columnas** se inspiró en [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), y las pruebas detalladas del [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) dieron forma a PDF a HTML y a las correcciones de división.

## Sobre el Plan 365 de código abierto

Proyecto **#017** del [Plan 365 de código abierto](https://github.com/rockbenben/365opensource) — una persona + IA, más de 300 proyectos de código abierto en un año.

[Envía tu idea →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
