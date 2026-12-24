# 002 - Tag da versão criada pela CI

Estado: implementada

## Por quê

Os produtos instalam por `github:nuvytech/nuvy-ui#vX.Y.Z`. A tag era feita à mão, e as versões 1.10.0 e 1.11.0 ficaram na main sem tag: nenhum produto conseguia usá-las. A versão também morava em dois lugares: a tag `v1.9.0` leva um `dist/` carimbado como 1.8.0.

## Atores e histórias

- H1. Como mantenedor, quero que a versão mesclada vire tag sozinha, para os produtos poderem atualizar.
- H2. Como mantenedor, quero que o PR me avise quando esqueci de subir a versão.
- H3. Como dev de um produto, quero que uma tag nunca mude de conteúdo.

## Requisitos funcionais

- RF-001 Push na main com os testes verdes cria a tag `vX.Y.Z` do `package.json` no próprio commit, se ela não existe.
- RF-002 Tag existente nunca é movida nem apagada. Se a criação falhar, a CI busca as tags de novo: verde só se a tag já existe com o mesmo conteúdo.
- RF-003 Versão inválida ou menor que a última marcada falha com o motivo.
- RF-004 Na main, conteúdo entregue diferente do da tag da mesma versão falha (dois PRs que subiram para o mesmo número).
- RF-005 No PR, mudar o que os produtos recebem sem subir a versão falha dizendo os arquivos e o que fazer. Fora da CI, a conferência avisa quando há mudança sem commit nesses caminhos ou no `package.json`.
- RF-006 A versão mora só no `package.json`; o gerador a lê de lá.

O que os produtos recebem: `dist/`, `layout/`, `logo/`, `modelos/`, `tokens.mjs` e os campos do `package.json` que mudam a instalação ou o que é exportado (todos, menos `version`, `description`, `scripts` e `devDependencies`).

## Requisitos não funcionais

- RNF-001 Permissão de escrita só no job que cria a tag, só na main; nenhum token novo; sem dependência npm.

## Critérios de aceite

- CA-1. `test/versao.test.mjs` cobre RF-001 a RF-005, inclusive num repositório git de mentira.
- CA-2. Subir o `package.json` sem `npm run gerar` faz `test/dist.test.mjs` falhar.

## Fora de escopo

- Atualizar os produtos para a tag nova e criar release no GitHub.
