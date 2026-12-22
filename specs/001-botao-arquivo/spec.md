# 001 - Botão do campo de arquivo

Estado: implementada (1.11.0)

## Por quê

No nuvy-obras (tema escuro), o botão "Escolher arquivo" do `<input type="file">` aparece com o estilo do navegador: parece rebaixado e destoa dos botões do nuvy-ui. Nas páginas com o layout `nv-` acontece o mesmo (botão cinza nativo dentro da caixa do campo).

## Atores e histórias

- H1. Como pessoa que usa um app NuvyTech, quero que o botão de escolher arquivo pareça um botão do app, para entender que ele é clicável e confiar na tela.
- H2. Como quem mantém um app, quero que isso venha do tema copiado do nuvy-ui, sem CSS próprio em cada projeto.

## Requisitos funcionais

- RF-001 Em apps spartan (`tema.css`), o `::file-selector-button` fica igual ao `hlmBtn variant="outline"`: altura h-9, raio do controle, borda, cor de fundo e de texto, nos modos claro e escuro.
- RF-002 No layout `nv-` (`layout.css`), o botão fica igual ao `nv-botao--secundario`, com altura `--nv-controle`, com ou sem `nv-entrada` no campo.
- RF-003 O texto ao lado ("Nenhum arquivo escolhido" ou o nome do arquivo) fica na mesma linha, centralizado na altura do botão; o campo com `hlmInput` ou `nv-entrada` perde a caixa.
- RF-004 Mouse em cima de qualquer parte do campo, foco pelo teclado, desabilitado e erro (`aria-invalid`, `data-matches-spartan-invalid`, `nv-entrada--invalida`) têm estado visível.
- RF-005 Cada regra sai com `::file-selector-button` e com `::-webkit-file-upload-button`, em regras separadas.

## Requisitos não funcionais

- RNF-001 No `tema.css`, as regras ficam fora de camada, para vencer os utilitários `file:` do `hlmInput`.
- RNF-002 Não mexer em largura, altura nem display do campo: `sr-only` e `hidden` continuam valendo.
- RNF-003 Foco com contorno cheio (3:1); `layout.css` sem cor literal.
- RNF-004 Sem dependência nova.

## Critérios de aceite

- CA-1. `npm test` verde, com `test/arquivo.test.mjs` conferindo RF-001, RF-002, RF-004, RF-005 e RNF-001.
- CA-2. Captura antes e depois nos dois modos (spartan e `nv-`), anexada ao PR.

## Fora de escopo

- Arrastar e soltar arquivo, lista de arquivos escolhidos e prévia de imagem.
- Traduzir o texto do botão: vem do navegador, no idioma dele.

## Pendências

- [A CONFIRMAR] Conferir no Firefox e no Safari do celular depois de copiar o tema para o nuvy-obras.
