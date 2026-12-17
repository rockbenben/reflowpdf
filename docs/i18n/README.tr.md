# ReflowPDF

> PDF'leri telefonda rahatça okumak için büyütün, sütunlara bölün veya çevrimdışı HTML'e aktarın — hepsi tarayıcıda.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Deneyin](https://pdf.newzone.top/tr/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · **Türkçe** · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![ReflowPDF çalışma alanı: Otomatik uyarlama, Sütun böl ve PDF'den HTML'ye](../../docs/screenshot-en.png)

ReflowPDF, telefonda metni çok küçük kalan bir PDF'i gerçekten okunabilir hâle getirir. Üç araç tek çalışma alanını paylaşır — **Otomatik uyarlama**, **Sütun böl** ve **PDF'den HTML'ye** — ve dosya tarayıcınızdan hiç çıkmaz; motor [k2pdfopt](https://www.willus.com/k2pdfopt/)'un WebAssembly'ye derlenmiş hâlidir.

- **Sütunları anlayan uyarlama, düz yakınlaştırma değil** — **Otomatik uyarlama** sütunları ve bölgeleri algılar, renk ve vektörleri korur; **Akıllı hibrit** tam genişlikteki başlık ve özetleri büyük metne akıtır (yalnızca dijital PDF'ler).
- **Kayıpsız sütun bölme** — rasterleştirmek yerine pdf-lib ile keser: metin seçilebilir kalır, bağlantılar ve yer imleri doğru parçaya eşlenir; tek/çift sayfaları ayrı ayarlama, sayfa aralığı ve özel okuma sırası dahildir.
- **Çevrimdışı HTML okuyucu** — **PDF'den HTML'ye** AVIF / WebP / JPEG sayfaları, tıklanabilir sayfa numaralarıyla katmanlı içindekiler eşliğinde tek dosya veya ZIP olarak aktarır.
- **Varsayılan olarak yerel** — k2pdfopt ve MuPDF WebAssembly olarak bir Web Worker'da çalışır; yükleme, hesap ve sunucu yok, ~36 MB'lık motor (CJK yazı tipleri dahil) ilk çalıştırmadan sonra önbelleğe alınır.
- **Ücretsiz ve açık kaynak** — AGPL-3.0, 19 arayüz dili, kurulum yok, güncel her masaüstü veya mobil tarayıcıda.

## Destek

| Yön | Ne elde edersiniz |
| --- | --- |
| Girdi | Metin katmanlı dijital PDF'ler (makaleler, raporlar, broşürler, N×M düzenler). Taramalar büyütülebilir veya bölünebilir; ancak **Metni akıt** için henüz olmayan OCR gerekir. |
| Çıktı | Telefon veya tablet PDF'i, kayıpsız vektör bölme PDF'i ya da AVIF / WebP / JPEG görselli çevrimdışı HTML sayfası |
| Tarayıcı | Güncel her masaüstü veya mobil tarayıcı. Otomatik uyarlama ~36 MB motoru bir kez indirir, sonra IndexedDB'de tutar. |
| Dosyalar nereye gider | Hiçbir yere — dönüşüm cihazınızdaki Web Worker'da çalışır. Yükleme, hesap ve sunucu yok. |
| Arayüz dilleri | 19 dil, yukarıda bağlantılı; kök URL tarayıcı dilini algılar ve son seçiminizi hatırlar. |
| Lisans | AGPL-3.0; çünkü dağıtılan `.wasm` MuPDF (AGPL-3.0) ve k2pdfopt (GPL-3.0) içerir. |

## Neler yapar

**Otomatik uyarlama — tek tık, dört düzen.**

| Düzen | Etki | En uygun olduğu |
| --- | --- | --- |
| **Büyüt** (varsayılan) | Renk ve vektörleri korur; sütun ve alanları algılar, her birini cihaz genişliğinde kendi sayfasına koyar | çok sütunlu makaleler ve görselli raporlar |
| **Akıllı hibrit** | İki sütunlu alanlar vektör ve büyütülmüş kalır; tam genişlik başlık ve özetler büyük metne akıtılır (yalnız dijital PDF; taramalar Büyüt'e döner) | tek ve iki sütunu karışan sayfalar |
| **Düzeni koru** | Her özgün sayfa → telefon genişliğine ölçeklenmiş bir sayfa, vektör ve renk bozulmadan | aslıyla karşılaştırma, görselleri bütün görme |
| **Metni akıt** | Gövde metnini tek büyük sütuna akıtır; rasterleşir, rengi kaybeder, karmaşık tabloları bozabilir | romanlar, notlar ve düz metinler |

Tek sütunlu sayfalarda **Büyüt** ve **Düzeni koru** aynı görünür; saf iki sütunlu sayfalarda **Akıllı hibrit**, **Büyüt**'e yakındır. Hedef cihaz Telefon ile Tablet arasında değişir; **Metni akıt** yazı tipi ölçeği, algılanacak en fazla sütun (1 / 2 / 4) ve beyaz kenar kırpmayı sunar.

**Sütun böl — kayıpsız vektör.** Rasterleştirmeden pdf-lib ile keser: metin seçilebilir kalır, renkler ve netlik bozulmaz, iç bağlantılar ve yer imleri doğru parçaya yeniden eşlenir. Kırmızı çizgileri sürükleyin veya sütunları otomatik algılayın; 2 / 3 / 4 sütun ve 2×2 hazır ayarları (en fazla 12 satır ve sütun), pt cinsinden örtüşme ve bütün bırakılacak sayfalar (`1, 8-9`) var. **Tek ve çift sayfaları ayrı ayarla** her iki tarafa kendi ızgarasını ve okuma sırasını verir; **Sayfa aralığı** tek PDF'te ızgaraları karıştırır (varsayılan 3 sütun, `5, 8-10` sayfalarında 4 sütun). Okuma sırası soldan sağa, sağdan sola veya özel — sütunları ya da çok satırlı düzenlerde her parçayı ayrı ayrı sürükleyin. **Önizleme** indirmeden önce sayfaları nihai çıktı sırasıyla gezdirir.

**PDF'den HTML'ye — çevrimdışı kaydırmalı okuyucu.** Sayfalar AVIF (varsayılan), WebP veya JPEG olur; 800 / 1200 / 1600 px ya da özel genişlik, **Küçük** (40), **Dengeli** (50), **Daha net** (65) ön ayarları veya 1–100 değeri kullanılır. Tek dosyada kendi kendine yeten HTML veya `index.html` ile `images/` içeren ZIP (Base64'ün görsellere eklediği ~%33'ten kaçınır) aktarın. PDF yer imleri tıklanabilir sayfa numaralarıyla katmanlı içindekiler olur. Akıtma veya bölmeden sonra **HTML olarak dışa aktar…** işlenmiş PDF'i yeniden yüklemeden kullanır ve girdiye göre boyut değişimini gösterir. Güçlü masaüstlerinde en fazla iki AVIF worker çalışır: 9 sayfalık örnekte bekleme 4,46 sn'den 2,88 sn'ye indi, çıktı bayt bayt aynı — [AVIF ölçümleri](../../docs/avif-benchmark.md).

## Hızlı başlangıç

1. <https://pdf.newzone.top/tr/> adresini açın — kök dilinizi algılar ya da sağ üst menüden seçin (19 dil, ör. `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Bir PDF'i sayfaya bırakın.
3. Bir araç seçin:
   - **Otomatik uyarlama** makaleler, raporlar ve düz metinler için — **Büyüt** ile başlayın.
   - **Sütun böl** çok sütunlu ızgaralar ve üçe katlanan broşürler için.
   - **PDF'den HTML'ye** çevrimdışı kaydırmalı sayfa için.
4. Sonucu görün ve indirin. Otomatik uyarlama veya Sütun böl sonrasında **HTML olarak dışa aktar…** sonucu doğrudan HTML dışa aktarıcısına taşır.

## Kullanım

**İlk çalıştırma.** Otomatik uyarlama ~36 MB motoru (CJK yazı tipleri dâhil) bayt ilerlemesi ve İptal düğmesiyle indirir; sonra IndexedDB'de kalır ve ETag ile doğrulanır, böylece sonraki ziyaretlerde tekrar indirilmez. Sütun böl ve PDF'den HTML'ye k2pdfopt motoruna ihtiyaç duymaz.

**Kapağı sağ sütunda olan üçe katlanan broşür.** **Sütun böl** → **3 sütun** seçin, **Tek ve çift sayfaları ayrı ayarla** seçeneğini açın, **Tek sayfalar**'da **Özel** seçip C'yi A'nın önüne taşıyın (C → A → B); **Çift sayfalar** soldan sağa (A → B → C) kalsın. İlgili sayfaya gidip kesim çizgilerini sürükleyin.

**Tek PDF'te birden çok ızgara.** 3 sütunla başlayın, **Sayfa aralığı**'nı açın, özgün sayfa numaralarını (ör. `5, 8-10`) girin ve o sayfaları 4 sütun yapın — ya da çiftleri okumak için 2 sütun. Öncelik: bütün sayfalar > sayfa aralığı > tek/çift > varsayılan düzen.

Tarayıcı son aracı, düzeni, cihazı ve dışa aktarma seçeneklerini hatırlar. PDF değiştirince kesim çizgileri, sayfa aralıkları ve bütün sayfalar sıfırlanır; PDF içeriği ve dosya adı asla saklanmaz.

## Sınırlamalar

- **Tam genişlikte bir sütunda düzen _ve_ büyük metin birlikte kazanılamaz.** Bilgi yoğunluğu iki seçenek bırakır: **Düzeni koru** (küçük metin) veya **Metni akıt** (düzen bozulur). **Akıllı hibrit** yalnız metin katmanlı dijital PDF'lerde yardımcı olur; taramalar **Büyüt**'e döner ve OCR yoktur.
- **Tablo veya formüllerin anlamsal yeniden kurulumu yok.** ReflowPDF büyütür ve keser; geniş bir tabloyu dikey ekran için yeniden dizmez. Bunun için yapay zekâ tabanlı bir düzen modeli (Adobe Liquid Mode / MinerU sınıfı) ve sunucu gerekir; yerel çalışma ilkesiyle çelişir.
- **PDF'den HTML'ye sayfaları görseldir.** Metin aranamaz veya kopyalanamaz, AVIF yavaştır ve küçük metin/vektör PDF'ler rasterleşince büyüyebilir.
- **Sütun böl kesim çizgisini aşan içeriği ayıramaz** (tam genişlik başlık, görsel ve tablolar kesilebilir) ve her sayfa ızgarası için ayrı düzen gerekir; taramalarda otomatik algılama yanılabilir.
- **Motor ilk Otomatik uyarlamada ~36 MB** (base-14 ve CJK yazı tipleri dâhil) ve cihaz piksel/DPI ön ayarlarının gerçek telefonlarda kalibre edilmesi gerekiyor (`src/engine/flags.ts` içindeki `DEVICES`).

## Kaynaktan derleme

```bash
bash scripts/fetch-src.sh          # k2pdfopt v2.55 + MuPDF 1.23.7 kaynaklarını al
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # birim + motor entegrasyon testleri
npm run build:pages && npx vite preview
```

> Görsel belirteçler `DESIGN.md` içinde; `npm run audit:design` kopyaların uyumunu denetler. Önizleme için `npm run dev` kullanmayın — Vite dev `publicDir`'den sunulan motoru `import()` edemez. Dağıtım, mimari ve `convertPdf` API'si [docs/development.md](../../docs/development.md) içinde.

## Lisans ve teşekkürler

Dağıtılan `.wasm` [MuPDF](https://mupdf.com/) (**AGPL-3.0** / ticari) ve [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**) içerdiğinden proje **AGPL-3.0** ile yayımlanır; güçlü copyleft tüm dağıtımı kapsar (tam metin [`LICENSE`](../../LICENSE)). willus.com (k2pdfopt) ve Artifex'e (MuPDF) teşekkürler. **Sütun böl** [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT) projesinden esinlendi; [issue #2](https://github.com/rockbenben/reflowpdf/issues/2)'deki ayrıntılı testler ve geri bildirim için mrfragger'a teşekkürler.

## 365 Açık Kaynak Planı hakkında

[365 Açık Kaynak Planı](https://github.com/rockbenben/365opensource) kapsamındaki **#017** numaralı proje — bir kişi + yapay zeka, bir yılda 300'den fazla açık kaynak proje.

[Fikrinizi paylaşın →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
