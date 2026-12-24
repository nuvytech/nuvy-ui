// Gera os arquivos do tema a partir de tokens.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rgbParaHex, rgbParaOklch } from './cor.mjs';
import { comum, marcas, graficos, forma, escalas } from '../tokens.mjs';
import { spriteIcones } from '../layout/icones.mjs';
import { rgb, resolver, pares, HOVER } from './verificar.mjs';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
// A versão mora só no package.json: subiu lá, `npm run gerar` leva para todo o dist/.
export const VERSAO = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8')).version;
const r3 = (n) => Number(n.toFixed(3));
export function css(v) {
  if (typeof v === 'string' && !v.startsWith('#')) return v; // já é CSS (ex.: com alfa)
  const [L, C, H] = rgbParaOklch(rgb(v));
  return C < 0.0005 ? `oklch(${r3(L)} 0 0)` : `oklch(${r3(L)} ${r3(C)} ${Number(H.toFixed(2))})`;
}
const hex = (v) => (rgb(v) ? rgbParaHex(rgb(v)) : v);
const ORDEM = [
  'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground',
  'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground',
  'accent', 'accent-foreground', 'destructive', 'destructive-foreground', 'border', 'input', 'ring',
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5',
  'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground', 'sidebar-accent',
  'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring',
  'success', 'success-foreground', 'warning', 'warning-foreground', 'info', 'info-foreground',
];
export function completo(marca, modo) {
  const t = resolver(marca, modo);
  return {
    ...t,
    'sidebar-primary': t.primary,
    'sidebar-primary-foreground': t['primary-foreground'],
    'sidebar-accent': t.accent,
    'sidebar-accent-foreground': t['accent-foreground'],
    'sidebar-ring': t.ring,
  };
}
export function bloco(seletor, t, extra = {}) {
  // color-scheme é propriedade de verdade (liga o escuro dos controles nativos); o resto vira variável.
  const linhas = Object.entries(extra).map(([k, v]) => (k === 'color-scheme' ? `  color-scheme: ${v};` : `  --${k}: ${v};`));
  for (const k of ORDEM) {
    const v = t[k];
    const h = hex(v);
    linhas.push(`  --${k}: ${css(v)};${typeof v === 'string' && !v.startsWith('#') ? '' : ` /* ${h} */`}`);
  }
  return `${seletor} {\n${linhas.join('\n')}\n}\n`;
}
const cabecalho = (marca) =>
  `/* nuvy-ui ${VERSAO} — tema NuvyTech, marca "${marca}". Arquivo gerado: não edite aqui.\n` +
  `   Para mudar, edite tokens.mjs no nuvy-ui, rode "npm run gerar" e copie de novo. */\n\n`;

const cabecalhoLayout = () =>
  `/* nuvy-ui ${VERSAO} — layout padrão NuvyTech (classes nv-). Arquivo gerado: não edite aqui.
` +
  `   Para mudar, edite layout/layout.css no nuvy-ui, rode "npm run gerar" e copie de novo.
` +
  `   Use junto com tokens-escuro.css (páginas sem JavaScript) ou tokens.css. */

`;

const HOVER_CSS = `/* Botão primário (e badge que é link) com o mouse em cima: a spartan clareia o fundo
   (hover:bg-primary/80), o que derruba o contraste do texto. Aqui ele vai na direção da cor do
   texto da página: escurece no claro, clareia no escuro, e o contraste só aumenta. */
@media (hover: hover) {
  :is([data-slot='button'], a[data-slot='badge']).bg-primary:hover {
    background-color: color-mix(in oklab, var(--primary) ${HOVER * 100}%, var(--foreground));
  }
}
/* Movimento do botão (igual ao layout padrão): sobe 1 px com brilho da própria cor e afunda ao clicar.
   Usa a propriedade translate (não transform) para não somar com utilitários da spartan. */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  [data-slot='button']:not(:disabled, [aria-disabled='true']) {
    transition-property: color, background-color, border-color, box-shadow, translate, scale;
    transition-duration: 150ms;
    transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
  }
  [data-slot='button'].bg-primary:not(:disabled, [aria-disabled='true']):hover {
    translate: 0 -1px;
    box-shadow: 0 8px 20px -8px color-mix(in oklab, var(--primary) 65%, transparent);
  }
  [data-slot='button']:not(:disabled, [aria-disabled='true']):active {
    translate: 0 0;
    scale: 0.98;
  }
}
`;
// Campo de arquivo: o botão do navegador vira o botão de contorno (outline) da spartan. Cada regra sai duas
// vezes, com ::file-selector-button e com ::-webkit-file-upload-button (Safari antigo): num seletor só, o
// navegador que não conhece um dos dois descarta a regra inteira.
const BOTAO_ARQUIVO = ['::file-selector-button', '::-webkit-file-upload-button'];
const regraArquivo = (seletor, corpo) =>
  BOTAO_ARQUIVO.map((p) => `${seletor.replaceAll('::botao', p)} {\n${corpo}}\n`).join('');
const ARQUIVO_CSS = `/* Campo de arquivo (<input type="file">): o botão "Escolher arquivo" do navegador vira o botão de contorno
   (outline) da spartan, com a mesma altura (h-9), raio, borda, cor, mouse em cima e foco, nos dois modos.
   Fora de camada, como as regras acima, para passar por cima dos utilitários file: do hlmInput. O campo com
   hlmInput perde a caixa (o botão já é o controle) e o "Nenhum arquivo escolhido" fica ao lado, na mesma
   linha. Não mexe em largura, altura nem display do campo: sr-only e hidden continuam valendo. */
input[type='file'] {
  color: var(--muted-foreground);
  cursor: pointer;
}
input[type='file'][data-slot='input'] {
  padding: 0;
  border-width: 0;
  background-color: transparent;
  box-shadow: none;
}
input[type='file']:is(:focus, :focus-visible) {
  outline: none;
  box-shadow: none;
}
input[type='file']:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
${regraArquivo(
  "input[type='file']::botao",
  `  height: 2.25rem;
  margin: 0 0.75rem 0 0;
  padding: 0 0.875rem;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25rem;
  color: var(--foreground);
  background-color: var(--background);
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) * 0.8);
  box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  cursor: pointer;
  transition: background-color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1),
    box-shadow 150ms cubic-bezier(0.2, 0, 0, 1);
`,
)}${regraArquivo(
  ".dark input[type='file']::botao",
  `  background-color: color-mix(in oklab, var(--input) 30%, transparent);
  border-color: var(--input);
`,
)}/* Mouse em cima de qualquer parte do campo (o clique no texto também abre a escolha). */
${regraArquivo(
  "input[type='file']:enabled:hover::botao",
  `  background-color: var(--muted);
`,
)}${regraArquivo(
  ".dark input[type='file']:enabled:hover::botao",
  `  background-color: color-mix(in oklab, var(--input) 50%, transparent);
`,
)}${regraArquivo(
  "input[type='file']:is([aria-invalid='true'], [data-matches-spartan-invalid='true'])::botao",
  `  border-color: var(--destructive);
`,
)}/* Foco pelo teclado: contorno cheio (3:1) de 2 px por dentro do botão; o navegador corta o que passa da
   caixa do campo, então um anel por fora não apareceria. */
${regraArquivo(
  "input[type='file']:focus-visible::botao",
  `  border-color: var(--ring);
  box-shadow: inset 0 0 0 1px var(--ring);
`,
)}${regraArquivo(
  "input[type='file']:disabled::botao",
  `  cursor: not-allowed;
`,
)}`;

const TAILWIND = `@theme inline {
  --color-destructive-foreground: var(--destructive-foreground);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
  --color-marca: var(--marca);
  --color-marca-2: var(--marca-2);
}

@layer base {
  * {
    @apply border-border outline-ring; /* contorno de foco com a cor cheia (3:1); a spartan usa /50 */
  }
  html {
    color-scheme: light;
  }
  html.dark {
    color-scheme: dark;
  }
  body {
    @apply bg-background text-foreground font-sans antialiased;
  }
  /* O preflight do Tailwind v4 deixa a seta nos botões; volta a mão. */
  button:not(:disabled),
  [role='button']:not([aria-disabled='true']) {
    cursor: pointer;
  }
  /* A spartan só estiliza o botão desabilitado por data-disabled. Botões que usam aria-disabled
     (para não perder o foco do teclado) ficam com a mesma aparência; o clique é barrado no handler. */
  [data-slot='button'][aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
`;

function forMarca(marca) {
  const m = marcas[marca];
  const extra = {
    radius: forma.radius,
    'font-sans': forma['font-sans'],
    'font-mono': forma['font-mono'],
    marca: m.marca,
    'marca-2': m['marca-2'],
    'gradiente-marca': `linear-gradient(90deg, ${m.marca}, ${m['marca-2']})`,
  };
  const tokens = bloco(':root', completo(marca, 'claro'), extra) + '\n' + bloco('.dark', completo(marca, 'escuro'));
  // Para páginas sem JavaScript (portal do site-factory, login do Keycloak): sempre escuro.
  const escuro = bloco(':root', completo(marca, 'escuro'), { ...extra, 'color-scheme': 'dark' });
  return { tokens, escuro, tema: tokens + '\n' + TAILWIND + '\n' + HOVER_CSS + '\n' + ARQUIVO_CSS };
}

export function jsonTokens() {
  const out = { versao: VERSAO, forma, marcas: {} };
  for (const marca of Object.keys(marcas)) {
    out.marcas[marca] = { nome: marcas[marca].nome, marca: marcas[marca].marca, 'marca-2': marcas[marca]['marca-2'] };
    for (const modo of ['claro', 'escuro']) {
      const t = completo(marca, modo);
      out.marcas[marca][modo] = Object.fromEntries(ORDEM.map((k) => [k, { css: css(t[k]), hex: hex(t[k]) }]));
    }
  }
  return out;
}

export function relatorio() {
  const out = {};
  for (const marca of Object.keys(marcas)) for (const modo of ['claro', 'escuro']) {
    const ps = pares(resolver(marca, modo), modo);
    out[`${marca}-${modo}`] = ps.map((p) => ({ nome: p.nome, r: Number(p.r.toFixed(2)), min: p.min, fg: rgbParaHex(p.fg), fundo: rgbParaHex(p.fundo) }));
  }
  return out;
}

// CSS da prévia: escuro por padrão; claro só quando [data-theme="light"] estiver no <html>.
export function cssPrevia() {
  const m = marcas.nuvytech;
  const extra = { marca: m.marca, 'marca-2': m['marca-2'], 'gradiente-marca': `linear-gradient(90deg, ${m.marca}, ${m['marca-2']})`, radius: forma.radius };
  return bloco(':root', completo('nuvytech', 'escuro'), { ...extra, 'color-scheme': 'dark' }) +
    bloco(':root[data-theme="light"]', completo('nuvytech', 'claro'), { 'color-scheme': 'light' });
}

// Tokens para importar no Penpot (Tokens > Tools > Import): $value/$type/$description, um conjunto por
// modo e temas Claro/Escuro. O Penpot lê cores em hex/rgb/hsl (não oklch), então vai o hex já calculado;
// a borda do escuro (branco a 10%) vira rgba.
export function jsonPenpot() {
  const m = marcas.nuvytech;
  const tok = (v, tipo, d = '') => ({ $value: String(v), $type: tipo, $description: d });
  const paraPenpot = (h) => {
    const a = /^oklch\(1 0 0 \/ (\d+)%\)$/.exec(h);
    return a ? `rgba(255, 255, 255, ${Number(a[1]) / 100})` : h;
  };
  const tokens = jsonTokens().marcas.nuvytech;
  const cores = (modo) => Object.fromEntries(Object.entries(tokens[modo]).map(([k, v]) => [k, tok(paraPenpot(v.hex), 'color')]));
  const grupo = (obj, tipo) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, tok(v, tipo)]));
  const global = {
    marca: { azul: tok(m.marca, 'color', 'Cor do logo. Só decoração e destaques grandes.'), ciano: tok(m['marca-2'], 'color', 'Fim do gradiente do logo.') },
    espacamento: grupo(escalas.espacamento, 'spacing'),
    raio: grupo(escalas.raios, 'borderRadius'),
    tamanho: grupo(escalas.tamanhos, 'sizing'),
    fonte: { sans: tok('Inter', 'fontFamilies'), mono: tok('Consolas', 'fontFamilies') },
    texto: Object.fromEntries(Object.entries(escalas.texto).flatMap(([k, t]) => [
      [`${k}-tamanho`, tok(t.size.replace('px', ''), 'fontSizes')],
      [`${k}-peso`, tok(t.weight, 'fontWeights')],
    ])),
  };
  const ids = { Claro: 'a1f0c3de-0001-4a00-8000-6e7579000001', Escuro: 'a1f0c3de-0002-4a00-8000-6e7579000002' };
  return {
    Global: global,
    'Cor/Claro': cores('claro'),
    'Cor/Escuro': cores('escuro'),
    $themes: ['Claro', 'Escuro'].map((n) => ({
      id: ids[n], name: n, group: 'Modo', description: '', isSource: false,
      selectedTokenSets: { Global: 'enabled', [`Cor/${n}`]: 'enabled' },
    })),
    $metadata: { tokenSetOrder: ['Global', 'Cor/Claro', 'Cor/Escuro'], activeThemes: ['Modo/Escuro'], activeSets: ['Global', 'Cor/Escuro'] },
  };
}

export const FAVICONS_BINARIOS = ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png'];
// Trecho do <head> com os arquivos na raiz do site (copiados por "npm run copiar-favicon").
export const FAVICON_HTML = `<!-- Favicon padrão NuvyTech (nuvy-ui ${VERSAO}) -->
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
<link rel="icon" href="/favicon-16x16.png" type="image/png" sizes="16x16" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
`;

// Todos os arquivos de dist/: caminho relativo -> conteúdo.
export function gerarArquivos() {
  const arquivos = new Map();
  for (const marca of Object.keys(marcas)) {
    const { tokens, escuro, tema } = forMarca(marca);
    arquivos.set(`${marca}/tokens.css`, cabecalho(marca) + tokens);
    arquivos.set(`${marca}/tokens-escuro.css`, cabecalho(marca) + escuro);
    arquivos.set(`${marca}/tema.css`, cabecalho(marca) + tema);
  }
  // Layout padrão (layout/layout.css): usa só variáveis do tema, então serve a qualquer marca.
  const layout = readFileSync(join(RAIZ, 'layout', 'layout.css'), 'utf8');
  for (const marca of Object.keys(marcas)) arquivos.set(`${marca}/layout.css`, cabecalhoLayout() + layout);
  arquivos.set('nuvytech/icones.svg', spriteIcones());
  // Logo oficial (logo/*.svg): vale para qualquer marca do pacote, hoje só a NuvyTech.
  for (const nome of ['logo.svg', 'logo-escuro.svg', 'favicon.svg']) {
    arquivos.set(`nuvytech/${nome}`, readFileSync(join(RAIZ, 'logo', nome), 'utf8'));
  }
  // Favicon padrão de todo projeto NuvyTech (ICO, PNG 16/32 e o de 180 px do iPhone): binários, gerados
  // de logo/favicon.svg por "npm run favicon".
  for (const nome of FAVICONS_BINARIOS) arquivos.set(`nuvytech/${nome}`, readFileSync(join(RAIZ, 'logo', nome)));
  arquivos.set('nuvytech/favicon.html', FAVICON_HTML);
  arquivos.set('penpot/tokens.json', JSON.stringify(jsonPenpot(), null, 2) + '\n');
  arquivos.set('tokens.json', JSON.stringify(jsonTokens(), null, 2) + '\n');
  return arquivos;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const [caminho, conteudo] of gerarArquivos()) {
    const destino = join(RAIZ, 'dist', caminho);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, conteudo);
  }
  console.log('dist/ gerado');
}
