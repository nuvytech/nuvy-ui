# Plano - 002 Tag da versão criada pela CI

Spec: `spec.md`

## Abordagem

`scripts/versao.mjs` lê o git e decide; o passo final do job "Marcar versão" cria a tag pela API do GitHub, que recusa nome já existente.

## Arquivos que mudam

| Arquivo | Mudança |
| ------- | ------- |
| `scripts/versao.mjs`, `test/versao.test.mjs` | regras e testes |
| `.github/workflows/ci.yml` | conferência no job `testes` (já obrigatório) e job "Marcar versão" |
| `scripts/gerar.mjs` | versão lida do `package.json` |

## Decisões e alternativas descartadas

- Job no `ci.yml` com `needs: testes`, em vez de workflow à parte com `workflow_run`: marca exatamente o commit testado. O workflow de Segurança não segura a tag.
- A "última marcada" conta só as tags da história do commit: reexecutar a CI de um commit antigo não falha.
- Na main, um grupo de concorrência por commit: num grupo só o GitHub descartaria a execução em espera e aquela versão ficaria sem tag.

## Checagem da constituição

- [x] `dist/` regenerado (sem mudança)
- [x] sem dependência npm nova
- [x] sem dado pessoal nem segredo
- [x] versão não sobe: o que os produtos recebem não muda

## Riscos

- Se dois PRs subirem para o mesmo número, a main fica vermelha até um PR subir de novo (RF-004).

## Como conferir

- `npm test` e `npm run conferir-versao`
