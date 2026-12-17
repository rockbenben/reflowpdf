# ReflowPDF

> Nagyítson, vágjon oszlopokra vagy exportáljon PDF-et offline HTML-be kényelmes telefonos olvasáshoz — mindezt a böngészőben.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Kipróbálom](https://pdf.newzone.top/hu/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · **Magyar**

![A ReflowPDF munkaterülete: Automatikus tördelés, Oszlopvágás és PDF → HTML](../../docs/screenshot-en.png)

A ReflowPDF a telefonon túl kicsi szövegű PDF-et valóban olvashatóvá teszi. Három eszköz osztozik egy munkaterületen — **Automatikus tördelés**, **Oszlopvágás** és **PDF → HTML** —, a fájl pedig soha nem hagyja el a böngészőt; a motor a [k2pdfopt](https://www.willus.com/k2pdfopt/), WebAssemblyre fordítva.

- **Oszlopokat értő tördelés, nem csak nagyítás** — az **Automatikus tördelés** felismeri az oszlopokat és területeket, megtartja a színt és a vektorokat, az **Intelligens hibrid** pedig a teljes szélességű címsorokat és kivonatokat nagy szöveggé tördeli (csak digitális PDF-eknél).
- **Veszteségmentes oszlopvágás** — raszterizálás helyett pdf-lib-bel vág: a szöveg kijelölhető marad, a hivatkozások és könyvjelzők a megfelelő darabhoz kerülnek; páros és páratlan oldalak külön beállítása, oldaltartomány és egyéni olvasási sorrend is van.
- **Offline HTML-olvasó** — a **PDF → HTML** AVIF / WebP / JPEG oldalakat exportál, a PDF könyvjelzői kattintható oldalszámú, többszintű tartalomjegyzékké válnak; egyetlen fájlként vagy ZIP-ben.
- **Alapból helyi** — a k2pdfopt és a MuPDF WebAssemblyként fut egy Web Workerben; nincs feltöltés, fiók vagy háttérrendszer, a ~36 MB-os motor (CJK betűtípusokkal) az első használat után gyorsítótárazódik.
- **Ingyenes és nyílt forráskódú** — AGPL-3.0, 19 felületi nyelv, telepítés nélkül, bármely aktuális asztali vagy mobil böngészőben.

## Támogatás

| Szempont | Mit kap |
| --- | --- |
| Bemenet | Szövegréteges digitális PDF-ek (cikkek, jelentések, brosúrák, N×M elrendezések). A szkennelések nagyíthatók vagy vághatók, de a **Szöveg újratördelése** OCR-t igényelne, ami még nincs. |
| Kimenet | Telefonos vagy tabletes PDF, veszteségmentes vektoros vágott PDF, vagy offline HTML AVIF / WebP / JPEG képekkel |
| Böngésző | Bármely aktuális asztali vagy mobil böngésző. Az Automatikus tördelés egyszer letölti a ~36 MB-os motort, majd az IndexedDB-ben tartja. |
| Hova kerülnek a fájlok | Sehová — a konvertálás az eszközén futó Web Workerben történik. Nincs feltöltés, fiók vagy háttérrendszer. |
| Felületi nyelvek | 19, fent linkelve; a gyökér URL felismeri a böngésző nyelvét és megjegyzi az utolsó választást. |
| Licenc | AGPL-3.0, mert a terjesztett `.wasm` MuPDF-et (AGPL-3.0) és k2pdfopt-ot (GPL-3.0) tartalmaz. |

## Mit tud

**Automatikus tördelés — egy kattintás, négy elrendezés.**

| Elrendezés | Hatás | Kinek való |
| --- | --- | --- |
| **Nagyítás** (alapértelmezett) | Megtartja a színt és a vektort; felismeri az oszlopokat és régiókat, és mindegyiket külön oldalra teszi eszközszélességben | többoszlopos cikkek és képes jelentések |
| **Intelligens hibrid** | A kétoszlopos régiók vektorként nagyítva maradnak, a teljes szélességű címek és összefoglalók nagy szöveggé tördelve (csak digitális PDF; a szkennelés visszatér a Nagyításhoz) | vegyes egy- és kétoszlopos oldalak |
| **Elrendezés megtartása** | Minden eredeti oldal → egy oldal a telefon szélességére méretezve, vektor és szín épen | összehasonlítás az eredetivel, teljes ábrák |
| **Szöveg újratördelése** | A törzsszöveget egy nagy oszlopba tördeli; rasterizál, elveszti a színt, összetett táblázatokat törhet | regények, jegyzetek és próza |

Egyoszlopos oldalon a **Nagyítás** és az **Elrendezés megtartása** ugyanúgy néz ki; tiszta kétoszlopos oldalon az **Intelligens hibrid** közel áll a **Nagyításhoz**. A céleszköz Telefon és Tablet között váltható; a **Szöveg újratördelése** betűméret-skálát, felismerhető oszlopok maximumát (1 / 2 / 4) és fehér margó levágását kínálja.

**Oszlopvágás — veszteségmentes vektor.** Rasterizálás nélkül vág pdf-lib-bel: a szöveg kijelölhető marad, a színek és az élesség épek, a belső hivatkozások és könyvjelzők a megfelelő darabhoz kerülnek. Húzza a piros vonalakat vagy használja az automatikus oszlopfelismerést; vannak 2 / 3 / 4 oszlopos és 2×2-es előbeállítások (legfeljebb 12 sor és oszlop), átfedés pt-ban és egészben hagyott oldalak (`1, 8-9`). A **Páros és páratlan oldalak külön beállítása** mindkét oldalparitásnak saját rácsot és olvasási sorrendet ad; az **Oldaltartomány** rácsokat kever egy PDF-ben (alapból 3 oszlop, a `5, 8-10` oldalakon 4 oszlop). Az olvasási sorrend balról jobbra, jobbról balra vagy egyéni — húzza az oszlopokat, vagy több sor esetén a darabokat külön. Az **Előnézet** letöltés előtt a végleges kimeneti sorrendben lapoz.

**PDF → HTML — offline, görgethető olvasó.** Az oldalak AVIF (alapértelmezett), WebP vagy JPEG formátumúak lesznek 800 / 1200 / 1600 px vagy egyéni szélességgel, **Kisebb** (40), **Normál** (50), **Élesebb** (65) előbeállítással vagy 1–100 értékkel. Exportálhat egy önálló HTML-fájlt vagy egy ZIP-et `index.html` és `images/` tartalommal (elkerüli a Base64 ~33%-os képméret-növelését). A PDF könyvjelzői kattintható oldalszámú, többszintű tartalomjegyzékké válnak. Tördelés vagy vágás után az **Exportálás HTML-ként…** újrafeltöltés nélkül használja a feldolgozott PDF-et, és megmutatja az eredetihez mért méretváltozást. Nagy teljesítményű asztali gépen legfeljebb két AVIF worker fut: egy 9 oldalas mintán a várakozás 4,46 másodpercről 2,88 másodpercre csökkent, bájtra azonos kimenettel — lásd az [AVIF mérések](../../docs/avif-benchmark.md) oldalt.

## Gyors indítás

1. Nyissa meg a <https://pdf.newzone.top/hu/> oldalt — a gyökér felismeri a nyelvét, vagy válasszon a jobb felső menüből (19 nyelv, pl. `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Dobjon be egy PDF-et az oldalra.
3. Válasszon eszközt:
   - **Automatikus tördelés** cikkekhez, jelentésekhez és prózához — kezdje a **Nagyítás** lehetőséggel.
   - **Oszlopvágás** többoszlopos rácsokhoz és háromrészes brosúrákhoz.
   - **PDF → HTML** offline, görgethető oldalhoz.
4. Nézze meg az eredményt, majd töltse le. Tördelés vagy vágás után az **Exportálás HTML-ként…** egyenesen a HTML-exportőrbe adja az eredményt.

## Használat

**Első futtatás.** Az Automatikus tördelés letölti a ~36 MB-os motort (CJK betűtípusokkal), bájtpontos folyamatjelzővel és Mégse gombbal; utána az IndexedDB-ben marad és ETag-gal ellenőrződik, így a következő látogatások nem töltik le újra. Az Oszlopvágáshoz és a PDF → HTML-hez nem kell a k2pdfopt motor.

**Háromrészes brosúra jobb oldali borítóval.** Válassza az **Oszlopvágás** → **3 oszlop** lehetőséget, kapcsolja be a **Páros és páratlan oldalak külön beállítása** opciót, a **Páratlan oldalak**-nál válassza az **Egyéni**-t, és húzza a C-t az A elé (C → A → B); a **Páros oldalak** maradjon balról jobbra (A → B → C). Lépjen a kívánt oldalra, és húzza a vágóvonalakat.

**Több rács egy PDF-ben.** Kezdjen 3 oszloppal, nyissa meg az **Oldaltartomány** opciót, írja be az eredeti oldalszámokat (pl. `5, 8-10`), majd azokon az oldalakon válasszon 4 oszlopot — vagy 2-t, hogy oszloponként párban olvassa. Elsőbbség: egész oldalak > oldaltartomány > páros/páratlan > alapértelmezett elrendezés.

A böngésző megjegyzi az utolsó eszközt, elrendezést, eszköztípust és exportbeállításokat. PDF-váltáskor a vágóvonalak, oldaltartományok és egész oldalak visszaállnak; a PDF tartalma és fájlneve soha nem tárolódik.

## Korlátok

- **Teljes szélességű oszlopnál az elrendezés _és_ a nagyobb szöveg nem nyerhet egyszerre.** Az információssűrűség két utat hagy: **Elrendezés megtartása** (kis szöveg) vagy **Szöveg újratördelése** (elrendezés törik). Az **Intelligens hibrid** csak szövegréteges digitális PDF-eknél segít; a szkennelés visszatér a **Nagyításhoz**, és nincs OCR.
- **Nincs szemantikus táblázat- vagy képlet-rekonstrukció.** A ReflowPDF nagyít és vág; egy széles táblázatot nem rendez át álló képernyőre. Ahhoz AI-elrendezési modell (Adobe Liquid Mode / MinerU szint) és háttérrendszer kellene, ami ellentmond a helyi feldolgozásnak.
- **A PDF → HTML oldalai képek.** A szöveg nem kereshető és nem másolható, az AVIF lassú, a kis szöveges vagy vektoros PDF pedig nagyobb lehet rasterizálás után.
- **Az Oszlopvágás nem választja szét a vágóvonalon átnyúló tartalmat** (a teljes szélességű címek, ábrák, táblázatok elvághatók), és rácsanként külön elrendezés kell; szkennelésnél az automatikus felismerés hibázhat.
- **A motor ~36 MB** az első Automatikus tördelésnél (base-14 és CJK betűtípusokkal), a pixelem/DPI előbeállítások pedig valódi telefonon kalibrálandók (`src/engine/flags.ts` `DEVICES`).

## Fordítás forrásból

```bash
bash scripts/fetch-src.sh          # k2pdfopt v2.55 + MuPDF 1.23.7 letöltése
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # egység- és motor-integrációs tesztek
npm run build:pages && npx vite preview
```

> A vizuális tokenek a `DESIGN.md`-ben vannak; a `npm run audit:design` ellenőrzi az egyezésüket. Előnézethez ne a `npm run dev`-et használja — a Vite dev nem tudja `import()`-olni a `publicDir`-ből szolgált motort. Telepítés, architektúra és a `convertPdf` API a [docs/development.md](../../docs/development.md) oldalon.

## Licenc és köszönet

A projekt **AGPL-3.0** alatt jelenik meg, mert a terjesztett `.wasm` tartalmazza a [MuPDF](https://mupdf.com/)-et (**AGPL-3.0** / kereskedelmi) és a [k2pdfopt](https://www.willus.com/k2pdfopt/)-ot (**GPL-3.0**); erős copyleftjük az egész terjesztésre vonatkozik (teljes szöveg a [`LICENSE`](../../LICENSE) fájlban). Köszönet a willus.com-nak (k2pdfopt) és az Artifexnek (MuPDF). Az **Oszlopvágás** a [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT) projektből merített ihletet; köszönet mrfraggernek az [issue #2](https://github.com/rockbenben/reflowpdf/issues/2)-ben végzett részletes tesztelésért és visszajelzésért.

## A 365 nyílt forráskódú tervről

A [365 nyílt forráskódú terv](https://github.com/rockbenben/365opensource) **#017** projektje — egy ember + AI, több mint 300 nyílt forráskódú projekt egy évben.

[Küldje el ötletét →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
