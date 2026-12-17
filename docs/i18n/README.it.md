# ReflowPDF

> Leggi i PDF comodamente sul telefono — ingrandisci, dividi le colonne o esporta in HTML offline, tutto nel browser.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Provalo](https://pdf.newzone.top/it/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Italiano** · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Area di lavoro di ReflowPDF: Adattamento auto, Dividi colonne e Da PDF a HTML](../../docs/screenshot-en.png)

ReflowPDF trasforma un PDF con testo troppo piccolo sul telefono in uno davvero leggibile. Tre strumenti condividono un'unica area di lavoro — **Adattamento auto**, **Dividi colonne** e **Da PDF a HTML** — e il file non lascia mai il browser; il motore è [k2pdfopt](https://www.willus.com/k2pdfopt/) compilato in WebAssembly.

- **Adattamento che legge le colonne, non un semplice zoom** — **Adattamento auto** rileva colonne e aree, mantiene colori e vettori, e **Ibrido smart** rifluisce titoli e abstract a tutta larghezza in testo grande (solo PDF digitali).
- **Dividi colonne senza perdita** — taglia con pdf-lib invece di rasterizzare: il testo resta selezionabile e link e segnalibri vengono rimappati sul blocco giusto; include pagine pari e dispari separate, intervalli e ordine di lettura personalizzato.
- **Lettore HTML offline** — **Da PDF a HTML** esporta pagine AVIF / WebP / JPEG con un indice annidato dei segnalibri, in un unico file o in ZIP.
- **Locale per impostazione predefinita** — k2pdfopt e MuPDF girano come WebAssembly in un Web Worker; nessun caricamento, account o backend, e il motore di ~36 MB (font CJK inclusi) viene messo in cache dopo il primo avvio.
- **Gratuito e open source** — AGPL-3.0, 19 lingue dell'interfaccia, senza installazione, in qualsiasi browser attuale desktop o mobile.

## Compatibilità

| Aspetto | Cosa ottieni |
| --- | --- |
| Input | PDF digitali con livello testo (articoli, report, dépliant, griglie N×M). Le scansioni si possono ingrandire o dividere, ma **Adatta testo** richiederebbe OCR, non ancora implementato. |
| Output | PDF per telefono o tablet, PDF diviso in vettoriale senza perdita, o pagina HTML offline con immagini AVIF / WebP / JPEG |
| Browser | Qualsiasi browser attuale desktop o mobile. Adattamento auto scarica il motore di ~36 MB una volta e lo tiene in IndexedDB. |
| Dove vanno i file | Da nessuna parte: la conversione gira in un Web Worker sul dispositivo. Nessun caricamento, account o backend. |
| Lingue dell'interfaccia | 19, elencate sopra; l'URL radice rileva la lingua del browser e ricorda l'ultima scelta. |
| Licenza | AGPL-3.0, perché il `.wasm` distribuito include MuPDF (AGPL-3.0) e k2pdfopt (GPL-3.0). |

## Cosa fa

**Adattamento auto: un clic, quattro impaginazioni.**

| Impaginazione | Effetto | Ideale per |
| --- | --- | --- |
| **Ingrandisci** (predefinito) | Mantiene colori e vettori; rileva colonne e zone e mette ciascuna su una pagina propria alla larghezza del dispositivo | articoli multicolonna e report con figure |
| **Ibrido smart** | Le zone a due colonne restano vettoriali e ingrandite; titoli e abstract a tutta larghezza diventano testo grande (solo PDF digitali; le scansioni tornano a Ingrandisci) | pagine che mescolano una e due colonne |
| **Mantieni layout** | Ogni pagina originale → una pagina scalata alla larghezza del telefono, vettore e colore intatti | confronto con l'originale, figure intere |
| **Adatta testo** | Rifluisce il corpo in un'unica colonna grande; rasterizza, perde colore e può rompere tabelle complesse | romanzi, appunti e prosa |

Su pagine a una colonna **Ingrandisci** e **Mantieni layout** sembrano uguali; su pagine puramente a due colonne **Ibrido smart** è vicino a **Ingrandisci**. Il dispositivo di destinazione alterna Telefono e Tablet; **Adatta testo** espone scala carattere, massimo di colonne da rilevare (1 / 2 / 4) e ritaglio margini bianchi.

**Dividi colonne: vettoriale senza perdita.** Taglia con pdf-lib senza rasterizzare: il testo resta selezionabile, colori e nitidezza intatti, link interni e segnalibri rimappati sul blocco corretto. Trascina le linee rosse o usa il rilevamento automatico delle colonne; predefiniti 2 / 3 / 4 colonne e 2×2 (fino a 12 righe e colonne), sovrapposizione in pt e pagine lasciate intere (`1, 8-9`). **Impostazioni separate per pagine pari e dispari** dà a ciascuna parità griglia e ordine di lettura propri; **Intervallo** mescola griglie in un PDF (3 colonne di default, 4 nelle pagine `5, 8-10`). L'ordine di lettura è da sinistra, da destra o personalizzato — trascina colonne, o singoli blocchi nelle griglie a più righe. **Anteprima** scorre le pagine nell'ordine finale prima del download.

**Da PDF a HTML: lettore offline a scorrimento.** Le pagine diventano AVIF (predefinito), WebP o JPEG a 800 / 1200 / 1600 px o larghezza personalizzata, con predefiniti **Compatto** (40), **Bilanciato** (50) e **Più nitido** (65) o un valore 1–100. Esporta un unico HTML autonomo o uno ZIP con `index.html` e `images/` (evita il ~33% che Base64 aggiunge alle immagini). I segnalibri del PDF diventano un indice annidato con numeri di pagina cliccabili. Dopo divisione o reflow, **Esporta come HTML…** riusa il PDF elaborato senza nuovo caricamento e mostra la differenza di dimensione rispetto all'originale. Su desktop capaci girano fino a due worker AVIF: un campione di 9 pagine è passato da 4,46 s a 2,88 s con output identico byte per byte; vedi le [misure AVIF](../../docs/avif-benchmark.md).

## Avvio rapido

1. Apri <https://pdf.newzone.top/it/> — la radice rileva la lingua o sceglila dal menu in alto a destra (19 lingue, es. `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Trascina un PDF nella pagina.
3. Scegli uno strumento:
   - **Adattamento auto** per articoli, report e prosa; parti da **Ingrandisci**.
   - **Dividi colonne** per griglie multicolonna e dépliant a tre ante.
   - **Da PDF a HTML** per una pagina offline a scorrimento.
4. Controlla il risultato e scarica. Dopo Adattamento auto o Dividi colonne, **Esporta come HTML…** porta il risultato dritto all'export HTML.

## Uso

**Primo avvio.** Adattamento auto scarica il motore di ~36 MB (font CJK inclusi) con avanzamento in byte e pulsante Annulla; poi resta in IndexedDB, rivalidato con ETag, quindi le visite successive non lo riscaricano. Dividi colonne e Da PDF a HTML non richiedono il motore k2pdfopt.

**Dépliant a tre ante con copertina a destra.** Scegli **Dividi colonne** → **3 colonne**, attiva **Impostazioni separate per pagine pari e dispari**, in **Pagine dispari** seleziona **Personalizzato** e sposta C prima di A (C → A → B); lascia **Pagine pari** da sinistra a destra (A → B → C). Vai alla pagina e trascina le linee di taglio.

**Più griglie in un PDF.** Parti da 3 colonne, apri **Intervallo**, inserisci i numeri di pagina originali (es. `5, 8-10`) e scegli 4 colonne per quelle pagine — o 2 per leggere le coppie di colonne. Priorità: pagine intere > intervallo > pari/dispari > layout predefinito.

Il browser ricorda ultimo strumento, impaginazione, dispositivo e opzioni di esportazione. Cambiando PDF si azzerano linee di taglio, intervalli e pagine intere; contenuto e nome del PDF non vengono mai salvati.

## Limiti

- **Non si può conservare il layout _e_ ingrandire il testo in una colonna a tutta larghezza.** La densità informativa impone una scelta: **Mantieni layout** (testo piccolo) o **Adatta testo** (layout rotto). **Ibrido smart** aiuta solo i PDF digitali con livello testo; le scansioni tornano a **Ingrandisci** e l'OCR non c'è.
- **Nessuna ricostruzione semantica di tabelle o formule.** ReflowPDF ingrandisce e taglia; non re-impagina una tabella larga per lo schermo verticale. Servirebbe un modello di layout IA (classe Adobe Liquid Mode / MinerU) e un backend, in conflitto con l'elaborazione locale.
- **Le pagine di Da PDF a HTML sono immagini.** Il testo non è cercabile né copiabile, AVIF è lento e un piccolo PDF testuale o vettoriale può crescere dopo la rasterizzazione.
- **Dividi colonne non separa contenuti che attraversano un taglio** (titoli, figure o tabelle a tutta larghezza possono essere tagliati) e ogni griglia richiede un layout proprio; il rilevamento automatico sulle scansioni può sbagliare.
- **Il motore pesa ~36 MB** al primo Adattamento auto (base-14 e font CJK inclusi) e i predefiniti pixel/DPI vanno ancora calibrati su telefoni reali (`DEVICES` in `src/engine/flags.ts`).

## Compila dai sorgenti

```bash
bash scripts/fetch-src.sh          # scarica k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # test unitari + integrazione motore
npm run build:pages && npx vite preview
```

> I token visivi vivono in `DESIGN.md`; `npm run audit:design` verifica che le copie coincidano. Non usare `npm run dev` per l'anteprima: Vite dev non può `import()` il motore servito da `publicDir`. Deploy, architettura e API `convertPdf` in [docs/development.md](../../docs/development.md).

## Licenza e crediti

Rilasciato sotto **AGPL-3.0** perché il `.wasm` distribuito include [MuPDF](https://mupdf.com/) (**AGPL-3.0** / commerciale) e [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); il loro copyleft governa l'intera distribuzione (testo completo in [`LICENSE`](../../LICENSE)). Grazie a willus.com (k2pdfopt) e Artifex (MuPDF). **Dividi colonne** si ispira a [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT); grazie a mrfragger per i test dettagliati e il feedback nella [issue #2](https://github.com/rockbenben/reflowpdf/issues/2).

## Informazioni sul 365 Open Source Plan

Progetto **#017** del [365 Open Source Plan](https://github.com/rockbenben/365opensource) — una persona + l'IA, oltre 300 progetti open source in un anno.

[Proponi la tua idea →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
