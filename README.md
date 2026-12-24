# nuvy-ui

O tema NuvyTech dos projetos com **spartan/ui + Tailwind v4**. É a fonte única das cores, do raio e das fontes, mais um gerador e uma conferência de contraste (WCAG AA). As decisões estão em [docs/superpowers/specs/2026-10-18-tema-nuvytech-design.md](docs/superpowers/specs/2026-10-18-tema-nuvytech-design.md):

- marca única NuvyTech;
- escuro por padrão;
- cantos padrão (estilo `vega`);
- fonte Inter.

Não há dependências npm. Precisa de Node 22 ou mais novo.

| Comando | O que faz |
|---|---|
| `npm run gerar` | gera `dist/` a partir de `tokens.mjs` |
| `npm test` | confere o contraste, se `dist/` está em dia, a cópia, o layout e o script do modo escuro |
| `npm run conferir-versao` | diz se o ramo precisa subir a versão (o mesmo que a CI confere no PR) |
| `npm run copiar -- <pasta-do-projeto>` | grava `src/styles/nuvy-tema.css` no projeto |
| `npm run previa` | monta `previa/tema-nuvytech.html` para ver as cores |
| `npm run referencia` | monta `previa/referencia.html`: cores, componentes, estados, contraste e escalas nos dois modos |

## O que tem aqui

- `tokens.mjs`: neutros, marca, gráficos, raio e fontes.
- `dist/nuvytech/tema.css`: o arquivo que os projetos Angular copiam. Traz as variáveis, os extras para o Tailwind, a base e a regra do botão com o mouse em cima.
- `dist/nuvytech/tokens.css`: só as variáveis, com o claro no `:root` e o escuro em `.dark`.
- `dist/nuvytech/tokens-escuro.css`: só o escuro, para páginas sem JavaScript (portal, Keycloak).
- `dist/nuvytech/layout.css`: o layout padrão (classes `nv-`) para páginas sem spartan. Fonte em `layout/layout.css`; use junto com `tokens-escuro.css` ou `tokens.css`.
- `dist/nuvytech/logo.svg`, `logo-escuro.svg` e `favicon.svg`: a logo oficial (ver a seção Logo). Fonte em `logo/`.
- `dist/tokens.json`: todos os valores em OKLCH e hex.
- `modelos/layout-exemplo.html`: página de exemplo com todas as peças do layout, com dados fictícios.
- Transições sutis (esqueleto, modal, aviso, menu suspenso): [docs/transicoes.md](docs/transicoes.md).
- Pilha de avisos `nuvyAviso` (`modelos/nuvy-aviso.js`): [docs/avisos.md](docs/avisos.md). Número animado `.nv-numero`: [docs/numero.md](docs/numero.md).
- Efeitos de vitrine (letreiro, borda viva, brilho, texto em gradiente, palavra que gira, cartão 3D) com `modelos/nuvy-efeitos.js`: [docs/efeitos.md](docs/efeitos.md). Regras de movimento (tokens, só `transform`/`opacity`, movimento reduzido): [docs/movimento.md](docs/movimento.md). Prévia: `previa/efeitos.html`.
- `modelos/layout-lateral-exemplo.html` e `modelos/nuvy-lateral.js`: variante com coluna lateral (recolhível, gaveta no celular); ver [docs/layout-lateral.md](docs/layout-lateral.md). Prévia: `previa/layout-lateral.html`.
- `modelos/`: o script do modo escuro (`nuvy-tema.js`), o serviço Angular do botão de tema e o preparo dos testes Vitest (`preparo-testes.ts`, copiado como `src/test-setup.ts`).

- `dist/penpot/tokens.json`: os mesmos tokens no formato do Penpot (ver [docs/penpot.md](docs/penpot.md)).

A referência visual (cores, tipografia, escalas, estados e componentes) está em [docs/referencia-visual.md](docs/referencia-visual.md). O passo a passo para cada tipo de projeto está em [docs/como-usar.md](docs/como-usar.md).

## Versão e tag

Os produtos instalam por `github:nuvytech/nuvy-ui#vX.Y.Z`, então versão sem tag não chega a ninguém. A CI cuida disso:

- **No PR**, o check `testes` falha se muda o que os produtos recebem (`dist/`, `layout/`, `logo/`, `modelos/`, `tokens.mjs` ou o que o `package.json` exporta) sem subir a `version` do `package.json`. Suba a versão, rode `npm run gerar` e inclua o `dist/` no PR. Para conferir antes do push: `npm run conferir-versao` (compara os commits do ramo com `origin/main` e avisa se há mudança sem commit nos caminhos entregues ou no `package.json`).
- **Na main**, com os testes verdes, o job "Marcar versão" cria a tag `vX.Y.Z` se ela ainda não existe. Ele nunca move nem apaga tag; se a criação falhar, busca as tags de novo e só termina verde se a tag já existe com o mesmo conteúdo. Versão inválida, menor que a última marcada, ou conteúdo mudado sem versão nova deixam a CI da main vermelha com o motivo.

Número: o último sobe em correção (1.11.1); o do meio, em novidade ou mudança de aparência (1.12.0); o primeiro, quando algo que os produtos usam some ou muda de nome (2.0.0).

## Logo

A logo oficial da NuvyTech (a mesma do site nuvytech.com.br) fica em `logo/` e é publicada em `dist/nuvytech/`:

| Arquivo | Uso |
|---|---|
| `logo.svg` | fundo claro (texto escuro) |
| `logo-escuro.svg` | fundo escuro (texto claro); **os apps são tema escuro, use este** |
| `favicon.svg` | ícone da aba do navegador |
| `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png` | o mesmo ícone em ICO e PNG, para navegadores antigos e o `/favicon.ico` que todo navegador pede |
| `apple-touch-icon.png` | 180 px, fundo branco, para a tela inicial do iPhone |
| `favicon.html` | o trecho do `<head>` com todos os acima |

Num app, o caminho no pacote é `nuvy-ui/dist/nuvytech/logo-escuro.svg`. Copie o arquivo para os assets do app (ou aponte o build para essa pasta) e use:

```html
<img src="assets/nuvytech/logo-escuro.svg" alt="NuvyTech" width="184" height="48" />
<link rel="icon" type="image/svg+xml" href="assets/nuvytech/favicon.svg" />
```

### Favicon padrão (todo projeto)

Todo site e app da NuvyTech usa o ícone da NuvyTech na aba, inclusive jogos e sites de exemplo; site de cliente usa enquanto o cliente não tiver logo própria. Para colocar num projeto:

```bash
npm run copiar-favicon -- ../caminho/do/projeto/public
```

O comando grava os cinco arquivos na pasta pública (a que vira a raiz do site). Depois cole no `<head>` o conteúdo de `dist/nuvytech/favicon.html`. Se a pasta pública não for a raiz do site, ajuste os `href`.

Para trocar a logo, edite os arquivos de `logo/` e rode `npm run gerar` (se mudar o `favicon.svg`, rode antes `npm run favicon`, que precisa do sharp: veja o topo de `scripts/favicon.mjs`); `npm test` falha se o `dist/` ficar desatualizado.
