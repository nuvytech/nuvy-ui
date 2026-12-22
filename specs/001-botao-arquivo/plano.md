# Plano - 001 Botão do campo de arquivo

Spec: `spec.md`

## Abordagem

Estilizar o `::file-selector-button` (e o `::-webkit-file-upload-button`) como o botão secundário de cada contexto e tirar a caixa do campo, para que o botão seja o controle e o texto fique ao lado na mesma altura.

## Arquivos que mudam

| Arquivo | Mudança |
| ------- | ------- |
| `scripts/gerar.mjs` | bloco `ARQUIVO_CSS` no fim do `tema.css`, fora de camada; `VERSAO` 1.11.0 |
| `layout/layout.css` | regras do campo de arquivo depois de `.nv-entrada--total` |
| `modelos/layout-exemplo.html` | campo "Contrato social" de exemplo |
| `test/arquivo.test.mjs` | testes novos |
| `docs/como-usar.md`, `docs/referencia-visual.md` | nota do campo de arquivo |
| `package.json`, `test/*.test.mjs`, `dist/` | versão 1.11.0 e `npm run gerar` |

## Decisões e alternativas descartadas

- Botão dentro da caixa do campo (como o padrão da spartan): descartado porque a caixa do `hlmInput` (h-9) não cabe um botão da mesma altura; o `file:h-7` de hoje passa do espaço e empurra o botão para baixo.
- Anel de foco por fora do botão: descartado porque o navegador corta o que passa da caixa do campo. O foco é a borda na cor `--ring` mais 1 px por dentro (2 px cheios).
- Um seletor só com os dois pseudo-elementos: descartado; o navegador que não conhece um deles descarta a regra inteira.

## Checagem da constituição

- [x] `dist/` regenerado
- [x] contraste AA conferido (usa só tokens que já passam: `--input`, `--border`, `--ring`, `--primary`)
- [x] sem cor fixa no `layout.css`, classes com `nv-`
- [x] sem dependência npm nova
- [x] sem dado pessoal nem segredo
- [x] versão subida (1.11.0)

## Riscos

- App que esconde o campo e usa um botão próprio: não muda nada (não mexemos em display, largura e altura).
- App com CSS próprio para o `file:` do `hlmInput`: o tema passa por cima, por estar fora de camada.

## Como conferir

- `npm test`
