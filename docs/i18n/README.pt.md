# ReflowPDF

> Amplie, divida ou converta um PDF em HTML offline para ler com conforto no celular, tudo no navegador.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](../../LICENSE) [![365 Open Source Plan #017](https://img.shields.io/badge/365%20Open%20Source%20Plan-%23017-1f6feb)](https://github.com/rockbenben/365opensource)

[▶ Experimente](https://pdf.newzone.top/pt/)

[English](../../README.md) · [简体中文](../../README.zh.md) · [繁體中文](README.zh-Hant.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Português** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Русский](README.ru.md) · [العربية](README.ar.md) · [हिन्दी](README.hi.md) · [Bahasa Indonesia](README.id.md) · [ไทย](README.th.md) · [Türkçe](README.tr.md) · [Tiếng Việt](README.vi.md) · [বাংলা](README.bn.md) · [Magyar](README.hu.md)

![Área de trabalho do ReflowPDF: Ajuste automático, Dividir colunas e PDF para HTML](../../docs/screenshot-en.png)

O ReflowPDF transforma um PDF com texto pequeno demais no celular em algo que dá para ler de verdade. Três ferramentas dividem a mesma área de trabalho — **Ajuste automático**, **Dividir colunas** e **PDF para HTML** — e o arquivo nunca sai do seu navegador; o motor é o [k2pdfopt](https://www.willus.com/k2pdfopt/) compilado em WebAssembly.

- **Reajuste que entende colunas, não é só zoom** — **Ajuste automático** detecta colunas e regiões, mantém cor e vetores, e **Híbrido inteligente** reflui títulos e resumos de largura total em letras grandes (só PDFs digitais).
- **Dividir colunas sem perda** — corta com pdf-lib em vez de rasterizar: o texto continua selecionável e links e marcadores são remapeados para o bloco certo; inclui páginas pares e ímpares separadas, intervalos e ordem de leitura personalizada.
- **Leitor HTML offline** — **PDF para HTML** exporta páginas AVIF / WebP / JPEG com um sumário aninhado de marcadores, num arquivo único ou num ZIP.
- **Local por padrão** — k2pdfopt e MuPDF rodam como WebAssembly num Web Worker; sem upload, conta ou backend, e o motor de ~36 MB (fontes CJK incluídas) fica em cache após o primeiro uso.
- **Grátis e de código aberto** — AGPL-3.0, interface em 19 idiomas, sem instalação, em qualquer navegador atual de desktop ou celular.

## Compatibilidade

| Aspecto | O que você tem |
| --- | --- |
| Entrada | PDFs digitais com camada de texto (artigos, relatórios, folhetos, grades N×M). Digitalizações ainda podem ser ampliadas ou divididas, mas **Refluir texto** exigiria OCR, ainda não implementado. |
| Saída | PDF para celular ou tablet, PDF dividido em vetor sem perda ou página HTML offline com imagens AVIF / WebP / JPEG |
| Navegador | Qualquer navegador atual de desktop ou celular. O Ajuste automático baixa o motor de ~36 MB uma vez e o guarda no IndexedDB. |
| Para onde vão os arquivos | Para lugar nenhum: a conversão roda num Web Worker no seu dispositivo. Sem upload, conta ou backend. |
| Idiomas da interface | 19, listados acima; a URL raiz detecta o idioma do navegador e lembra a última escolha. |
| Licença | AGPL-3.0, porque o `.wasm` distribuído inclui MuPDF (AGPL-3.0) e k2pdfopt (GPL-3.0). |

## O que faz

**Ajuste automático: um clique, quatro layouts.**

| Layout | Efeito | Melhor para |
| --- | --- | --- |
| **Ampliar** (padrão) | Mantém cores e vetores; detecta colunas e regiões e coloca cada uma em sua própria página na largura do dispositivo | artigos multicoluna e relatórios com imagens |
| **Híbrido inteligente** | Regiões de duas colunas ficam em vetor ampliado; títulos e resumos de largura total são refluídos em texto grande (só PDF digital; digitalizações voltam para Ampliar) | páginas que misturam uma e duas colunas |
| **Manter layout** | Cada página original → uma página escalada à largura do celular, vetor e cor intactos | comparar com o original ou ver imagens inteiras |
| **Refluir texto** | Reflui o corpo em uma única coluna grande; rasteriza, perde cor e pode quebrar tabelas complexas | romances, notas e prosa |

Em páginas de uma coluna, **Ampliar** e **Manter layout** ficam iguais; em páginas de duas colunas puras, **Híbrido inteligente** fica perto de **Ampliar**. O dispositivo alterna entre Celular e Tablet; **Refluir texto** expõe escala da fonte, máximo de colunas a detectar (1 / 2 / 4) e corte de margens brancas.

**Dividir colunas: vetorial sem perda.** Corta com pdf-lib sem rasterizar: o texto continua selecionável, cores e nitidez ficam intactas, e links internos e marcadores são remapeados para o bloco certo. Arraste as linhas vermelhas ou use detecção automática de colunas; há predefinições de 2 / 3 / 4 colunas e 2×2 (até 12 linhas e colunas), sobreposição em pt e páginas mantidas inteiras (`1, 8-9`). **Separar páginas pares e ímpares** dá a cada paridade sua própria grade e ordem de leitura; **Intervalo** mistura grades num PDF (3 colunas por padrão, 4 nas páginas `5, 8-10`). A ordem de leitura é da esquerda à direita, da direita à esquerda ou personalizada — arraste colunas, ou blocos individuais em layouts de várias linhas. **Prévia** percorre as páginas na ordem final antes de baixar.

**PDF para HTML: um leitor offline com rolagem.** As páginas viram AVIF (padrão), WebP ou JPEG com 800 / 1200 / 1600 px ou largura personalizada, com predefinições **Compacto** (40), **Equilibrado** (50) e **Mais nítido** (65) ou um valor de 1 a 100. Exporte um único HTML autocontido ou um ZIP com `index.html` e `images/` (evita os ~33% que o Base64 adiciona às imagens). Os marcadores do PDF viram um sumário aninhado com números de página clicáveis. Depois de refluir ou dividir, **Exportar como HTML…** reutiliza o PDF processado sem novo upload e mostra a diferença de tamanho em relação ao original. Em desktops capazes, até dois workers AVIF rodam: uma amostra de 9 páginas caiu de 4,46 s para 2,88 s com saída idêntica byte a byte; veja as [medições AVIF](../../docs/avif-benchmark.md).

## Início rápido

1. Abra <https://pdf.newzone.top/pt/> — a raiz detecta seu idioma ou escolha no menu superior direito (19 idiomas, como `/zh/`, `/ja/`, `/de/`, `/ar/`).
2. Solte um PDF na página.
3. Escolha uma ferramenta:
   - **Ajuste automático** para artigos, relatórios e prosa; comece por **Ampliar**.
   - **Dividir colunas** para grades multicoluna e folhetos trípticos.
   - **PDF para HTML** para uma página offline com rolagem.
4. Veja o resultado e baixe. Depois de Ajuste automático ou Dividir colunas, **Exportar como HTML…** leva o resultado direto ao exportador HTML.

## Uso

**Primeiro uso.** O Ajuste automático baixa o motor de ~36 MB (fontes CJK incluídas) com progresso em bytes e botão Cancelar; depois ele fica no IndexedDB, revalidado por ETag, então visitas seguintes não baixam de novo. Dividir colunas e PDF para HTML não precisam do motor k2pdfopt.

**Tríptico com a capa na coluna direita.** Escolha **Dividir colunas** → **3 cols**, ative **Separar páginas pares e ímpares**, em **Páginas ímpares** selecione **Personalizada** e arraste C para antes de A (C → A → B); deixe **Páginas pares** em Da esquerda à direita (A → B → C). Vá até a página e arraste as linhas de corte.

**Várias grades num PDF.** Comece com 3 colunas, abra **Intervalo**, digite os números de página originais (ex. `5, 8-10`) e escolha 4 colunas para essas páginas — ou 2 para ler cada par de colunas. Prioridade: páginas inteiras > intervalo > pares/ímpares > layout padrão.

O navegador lembra a última ferramenta, layout, dispositivo e opções de exportação. Trocar de PDF redefine linhas de corte, intervalos e páginas inteiras; conteúdo e nome do PDF nunca são guardados.

## Limitações

- **Não dá para manter o layout _e_ aumentar o texto numa coluna de largura total.** A densidade de informação obriga a escolher: **Manter layout** (texto pequeno) ou **Refluir texto** (layout quebrado). **Híbrido inteligente** só ajuda em PDFs digitais com camada de texto; digitalizações voltam para **Ampliar** e não há OCR.
- **Sem reconstrução semântica de tabelas ou equações.** O ReflowPDF amplia e corta; não remonta uma tabela larga para tela vertical. Isso exigiria um modelo de layout com IA (classe Adobe Liquid Mode / MinerU) e backend, o que conflita com o processamento local.
- **As páginas de PDF para HTML são imagens.** O texto não pode ser pesquisado nem copiado, o AVIF demora e um PDF pequeno de texto/vetor pode crescer ao ser rasterizado.
- **Dividir colunas não separa conteúdo que cruza um corte** (títulos, figuras ou tabelas de largura total podem ser cortados) e cada grade precisa de um layout próprio; a detecção automática em digitalizações pode errar.
- **O motor tem ~36 MB** no primeiro Ajuste automático (base-14 e fontes CJK incluídas), e as predefinições de pixels/DPI ainda precisam de calibração em celulares reais (`DEVICES` em `src/engine/flags.ts`).

## Compilar a partir do código

```bash
bash scripts/fetch-src.sh          # baixa k2pdfopt v2.55 + MuPDF 1.23.7
npm run build:wasm                 # Docker + Emscripten → dist/k2pdfopt.{mjs,wasm}
npm test && npm run test:engine    # testes unitários + de integração do motor
npm run build:pages && npx vite preview
```

> Os tokens visuais ficam em `DESIGN.md`; `npm run audit:design` verifica se as cópias batem. Não use `npm run dev` para pré-visualizar: o Vite dev não consegue `import()` o motor servido de `publicDir`. Implantação, arquitetura e API `convertPdf` em [docs/development.md](../../docs/development.md).

## Licença e créditos

Publicado sob **AGPL-3.0** porque o `.wasm` distribuído inclui [MuPDF](https://mupdf.com/) (**AGPL-3.0** / comercial) e [k2pdfopt](https://www.willus.com/k2pdfopt/) (**GPL-3.0**); o copyleft rege toda a distribuição (texto completo em [`LICENSE`](../../LICENSE)). Obrigado a willus.com (k2pdfopt) e Artifex (MuPDF). **Dividir colunas** foi inspirado em [mrfragger/pdf-bookmark-editor](https://github.com/mrfragger/pdf-bookmark-editor) (`pdfcolumnsplitter.html`, MIT), e os testes detalhados da [issue #2](https://github.com/rockbenben/reflowpdf/issues/2) moldaram o PDF para HTML e as correções de divisão.

## Sobre o Plano 365 Open Source

Projeto **#017** do [Plano 365 Open Source](https://github.com/rockbenben/365opensource) — uma pessoa + IA, mais de 300 projetos open-source em um ano.

[Envie sua ideia →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
