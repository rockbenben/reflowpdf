# ReflowPDF

> Agrandir, découper ou exporter un PDF en HTML hors ligne pour le lire confortablement sur téléphone, tout dans le navigateur.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Essayer](https://pdf.newzone.top/fr/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Português](README.pt.md) · **Français** · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Espace de travail ReflowPDF : Adaptation auto, Découpe colonnes et PDF en HTML](../../docs/screenshot-en.png)

ReflowPDF transforme un PDF dont le texte est trop petit sur téléphone en un document vraiment lisible. Trois outils partagent un même espace de travail — **Adaptation auto**, **Découpe colonnes** et **PDF en HTML** — et le fichier ne quitte jamais votre navigateur ; le moteur est [k2pdfopt](https://www.willus.com/k2pdfopt/) compilé en WebAssembly.

- **Une adaptation qui comprend les colonnes, pas un simple zoom** — **Adaptation auto** détecte colonnes et zones, garde les couleurs et les vecteurs, et **Hybride malin** refond les titres et résumés pleine largeur en gros texte (PDF numériques uniquement).
- **Découpe colonnes sans perte** — découpe avec pdf-lib au lieu de rasteriser : le texte reste sélectionnable, les liens et signets sont remappés vers le bon bloc, avec pages paires/impaires séparées, plages de pages et ordre de lecture personnalisé.
- **Lecteur HTML hors ligne** — **PDF en HTML** exporte des pages AVIF / WebP / JPEG avec un sommaire imbriqué des signets, en un seul fichier ou en ZIP.
- **Local par défaut** — k2pdfopt et MuPDF tournent en WebAssembly dans un Web Worker ; ni envoi, ni compte, ni serveur, et le moteur d'environ 36 Mo (polices CJK incluses) est mis en cache après le premier lancement.
- **Gratuit et libre** — AGPL-3.0, interface en 19 langues, sans installation, dans tout navigateur actuel, ordinateur ou mobile.

## Compatibilité

| Aspect | Ce que vous obtenez |
| --- | --- |
| Entrée | PDF numériques avec couche de texte (articles, rapports, dépliants, grilles N×M). Les scans peuvent être agrandis ou découpés, mais **Refondre le texte** demanderait de l'OCR, non implémenté. |
| Sortie | PDF téléphone ou tablette, PDF découpé en vecteur sans perte, ou page HTML hors ligne en images AVIF / WebP / JPEG |
| Navigateur | Tout navigateur actuel, ordinateur ou mobile. L'Adaptation auto télécharge le moteur d'environ 36 Mo une fois, puis le garde dans IndexedDB. |
| Où vont les fichiers | Nulle part : la conversion tourne dans un Web Worker sur votre appareil. Ni envoi, ni compte, ni serveur. |
| Langues de l'interface | 19, listées ci-dessus ; l'URL racine détecte la langue du navigateur et retient le dernier choix. |
| Licence | AGPL-3.0, car le `.wasm` distribué embarque MuPDF (AGPL-3.0) et k2pdfopt (GPL-3.0). |

## Ce qu'il fait

**Adaptation auto : un clic, quatre mises en page.**

| Mise en page | Effet | Idéal pour |
| --- | --- | --- |
| **Agrandir** (par défaut) | Garde couleurs et vecteurs ; détecte colonnes et zones et place chacune sur sa propre page à la largeur de l'appareil | articles multi-colonnes et rapports avec figures |
| **Hybride malin** | Les zones à deux colonnes restent en vecteur agrandi ; titres et résumés pleine largeur sont refondus en gros texte (PDF numériques uniquement ; les scans retombent sur Agrandir) | pages mêlant une et deux colonnes |
| **Conserver l'aspect** | Chaque page source → une page mise à l'échelle du téléphone, vecteur et couleurs intacts | comparer à l'original ou voir les figures en entier |
| **Refondre le texte** | Refond le corps en une seule grande colonne ; rastérise, perd les couleurs et peut casser les tableaux complexes | romans, notes et prose |

Sur une page à une colonne, **Agrandir** et **Conserver l'aspect** se ressemblent ; sur une page purement deux colonnes, **Hybride malin** est proche d'**Agrandir**. L'appareil cible alterne Téléphone et Tablette ; **Refondre le texte** expose l'échelle de police, le nombre max de colonnes à détecter (1 / 2 / 4) et la suppression des marges blanches.

**Découpe colonnes : vectorielle sans perte.** Découpe avec pdf-lib sans rastériser : le texte reste sélectionnable, couleurs et netteté sont intactes, et liens internes et signets sont remappés vers le bon bloc. Faites glisser les lignes rouges ou utilisez la détection automatique des colonnes ; préréglages 2 / 3 / 4 colonnes et 2×2 (jusqu'à 12 lignes et colonnes), chevauchement en pt et pages conservées entières (`1, 8-9`). **Séparer les pages paires et impaires** donne à chaque parité sa propre grille et son ordre de lecture ; **Plage de pages** mélange les grilles dans un PDF (3 colonnes par défaut, 4 sur les pages `5, 8-10`). L'ordre de lecture est gauche à droite, droite à gauche ou personnalisé — faites glisser les colonnes, ou chaque bloc en plusieurs lignes. **Aperçu** parcourt les pages dans l'ordre final avant le téléchargement.

**PDF en HTML : un lecteur hors ligne à défilement.** Les pages deviennent AVIF (par défaut), WebP ou JPEG en 800 / 1200 / 1600 px ou largeur personnalisée, avec les préréglages **Compact** (40), **Équilibré** (50) et **Plus net** (65) ou une valeur de 1 à 100. Exportez un fichier HTML autonome ou un ZIP avec `index.html` et `images/` (évite les ~33 % ajoutés par Base64 aux images). Les signets du PDF deviennent un sommaire imbriqué avec numéros de page cliquables. Après un reflow ou une découpe, **Exporter en HTML…** réutilise le PDF traité sans nouvel envoi et affiche la variation de taille par rapport à l'original. Sur les ordinateurs capables, jusqu'à deux workers AVIF tournent : sur un échantillon de 9 pages, l'attente passe de 4,46 s à 2,88 s avec une sortie identique octet pour octet ; voir les [mesures AVIF](../../docs/avif-benchmark.md).

## Démarrage rapide

1. Ouvrez <https://pdf.newzone.top/fr/> — la racine détecte votre langue ou choisissez-la dans le menu en haut à droite (19 langues, comme `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Déposez un PDF sur la page.
3. Choisissez un outil :
   - **Adaptation auto** pour articles, rapports et prose ; commencez par **Agrandir**.
   - **Découpe colonnes** pour les grilles multi-colonnes et les dépliants triples.
   - **PDF en HTML** pour une page hors ligne à défilement.
4. Vérifiez le résultat et téléchargez. Après Adaptation auto ou Découpe colonnes, **Exporter en HTML…** confie le résultat directement à l'export HTML.

## Utilisation

**Premier lancement.** L'Adaptation auto télécharge le moteur d'environ 36 Mo (polices CJK incluses) avec progression en octets et bouton Annuler ; il reste ensuite dans IndexedDB, revalidé par ETag, donc les visites suivantes ne le retéléchargent pas. Découpe colonnes et PDF en HTML n'ont pas besoin du moteur k2pdfopt.

**Dépliant triple avec couverture à droite.** Choisissez **Découpe colonnes** → **3 colonnes**, activez **Séparer les pages paires et impaires**, dans **Pages impaires** prenez **Personnalisé** et placez C devant A (C → A → B) ; laissez **Pages paires** en Gauche à droite (A → B → C). Allez à la page voulue et faites glisser ses lignes de coupe.

**Plusieurs grilles dans un PDF.** Commencez à 3 colonnes, ouvrez **Plage de pages**, saisissez les numéros d'origine (ex. `5, 8-10`), puis choisissez 4 colonnes pour ces pages — ou 2 pour lire chaque paire de colonnes. Priorité : pages entières > plage de pages > paires/impaires > mise en page par défaut.

Le navigateur retient le dernier outil, la mise en page, l'appareil et les options d'export. Changer de PDF réinitialise lignes de coupe, plages et pages entières ; le contenu et le nom du PDF ne sont jamais enregistrés.

## Limites

- **Impossible de garder la mise en page _et_ d'agrandir le texte sur une colonne pleine largeur.** La densité d'information impose un choix : **Conserver l'aspect** (texte petit) ou **Refondre le texte** (mise en page cassée). **Hybride malin** n'aide que les PDF numériques avec couche de texte ; les scans retombent sur **Agrandir** et l'OCR n'est pas implémenté.
- **Pas de reconstruction sémantique des tableaux ni des équations.** ReflowPDF agrandit et découpe ; il ne remet pas en page un tableau large pour un écran vertical. Il faudrait un modèle de mise en page IA (classe Adobe Liquid Mode / MinerU) et un serveur, ce qui contredit le traitement local.
- **Les pages de PDF en HTML sont des images.** Le texte n'est ni recherchable ni copiable, AVIF encode lentement, et un petit PDF textuel ou vectoriel peut grossir après rastérisation.
- **Découpe colonnes ne sépare pas ce qui traverse une ligne de coupe** (titres, figures ou tableaux pleine largeur peuvent être tranchés), et chaque grille demande sa propre mise en page ; la détection automatique sur scans peut se tromper.
- **Le moteur pèse ~36 Mo** au premier reflow (base-14 et polices CJK incluses), et les préréglages pixels/DPI restent à calibrer sur de vrais téléphones (`DEVICES` dans `src/engine/flags.ts`).

## Compiler depuis les sources

```bash
bash scripts/fetch-src.sh          # récupère k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # tests unitaires + intégration moteur
npm run build:pages && npx vite preview
```

> Les tokens visuels vivent dans `DESIGN.md` ; `npm run audit:design` vérifie que les copies restent alignées. N'utilisez pas `npm run dev` pour prévisualiser : Vite dev ne peut pas `import()` le moteur servi depuis `publicDir`. Déploiement, architecture et API `convertPdf` dans [docs/development.md](../../docs/development.md).

## Licence et crédits

Publié sous **AGPL-3.0** car le `.wasm` distribué embarque [MuPDF](https://mupdf.com/) (**AGPL-3.0** / commercial) et [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**) ; leur copyleft fort régit toute la distribution (texte complet dans [`LICENSE`](../../LICENSE)). Merci à willus.com (k2pdfopt) et Artifex (MuPDF). **Découpe colonnes** s'inspire de [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), et les tests détaillés de l'[issue #2](https://github.com/rockbenben/reflowpdf/issues/2) ont façonné PDF en HTML et les correctifs de découpe.

## À propos du 365 Open Source Plan

Projet **#017** du [365 Open Source Plan](https://github.com/rockbenben/365opensource) — une personne + l'IA, plus de 300 projets open source en un an.

[Proposez votre idée →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
