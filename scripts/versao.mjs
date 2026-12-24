// Versão e tag do pacote. Os produtos instalam por "github:nuvytech/nuvy-ui#vX.Y.Z": sem a tag, a
// versão nova não chega a ninguém. A CI (.github/workflows/ci.yml) usa os dois comandos:
//   node scripts/versao.mjs pr [base]   no PR: falha se o que os produtos recebem muda sem subir a versão
//   node scripts/versao.mjs marcar      na main: diz qual tag criar (saída "tag") ou falha explicando
// O "pr" também avisa (sem falhar) quando há mudança sem commit no que é entregue: ela fica fora da conta.
// Este script só lê o git; quem cria a tag é o passo da CI. Tag existente nunca é movida nem apagada.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// O que os produtos importam ou copiam do pacote. scripts/, docs/, previa/, specs/ e test/ ficam de fora.
export const ENTREGUE = ['dist', 'layout', 'logo', 'modelos', 'tokens.mjs'];

export function lerVersao(v) {
  if (typeof v !== 'string' || !/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(v)) return null;
  return v.split('.').map(Number);
}

export function comparar(a, b) {
  const [x, y] = [lerVersao(a), lerVersao(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

export function ultimaVersao(tags) {
  const versoes = tags.filter((t) => t.startsWith('v') && lerVersao(t.slice(1))).map((t) => t.slice(1));
  return versoes.sort(comparar).at(-1) ?? null;
}

// O package.json sem os campos que não mudam nada para quem instala.
export function oQueOPacoteExporta(pacote) {
  const { version, description, scripts, devDependencies, ...resto } = pacote;
  return JSON.stringify(resto, null, 1);
}

const listar = (arquivos) =>
  arquivos.slice(0, 5).join(', ') + (arquivos.length > 5 ? ` e mais ${arquivos.length - 5}` : '');

const invalida = (v) => `"${v}" no package.json não é uma versão válida. Use três números, como 1.12.0.`;

function comoSubir(versao) {
  const [maior, menor, correcao] = lerVersao(versao);
  return `Troque "version" no package.json (${maior}.${menor}.${correcao + 1} para correção, ${maior}.${menor + 1}.0 para novidade) e rode "npm run gerar".`;
}

// Devolve a mensagem de erro, ou null se o PR está certo.
export function conferirPr({ versaoBase, versao, mudou, tags }) {
  if (!lerVersao(versao)) return invalida(versao);
  if (lerVersao(versaoBase)) {
    const passo = comparar(versao, versaoBase);
    if (passo < 0) return `A versão ${versao} é menor que a da main (${versaoBase}). ${comoSubir(versaoBase)}`;
    if (passo === 0) {
      if (!mudou.length) return null;
      return `O que os produtos recebem mudou (${listar(mudou)}), mas a versão continua ${versao}. ${comoSubir(versao)}`;
    }
  }
  const ultima = ultimaVersao(tags);
  if (ultima && comparar(versao, ultima) <= 0) {
    return `A versão ${versao} não passa da última marcada (${ultima}). ${comoSubir(ultima)}`;
  }
  return null;
}

// tagsNaHistoria: só as tags de commits anteriores a este (ou dele mesmo). Assim, reexecutar a CI de um
// commit antigo não compara com uma tag feita depois. mudou: diferença entre a tag desta versão e agora,
// esteja a tag na história ou não (outra execução pode ter marcado um commit mais novo).
export function decidirMarca({ versao, tags, tagsNaHistoria, mudou }) {
  if (!lerVersao(versao)) return { erro: invalida(versao) };
  const ultima = ultimaVersao(tagsNaHistoria);
  if (ultima && comparar(versao, ultima) < 0) {
    return { erro: `A versão ${versao} é menor que a última marcada (${ultima}). ${comoSubir(ultima)}` };
  }
  const tag = `v${versao}`;
  if (!tags.includes(tag)) return { tag };
  if (mudou.length) {
    return {
      erro: `O que os produtos recebem mudou (${listar(mudou)}) em relação à tag ${tag}, que não pode mudar de lugar. ${comoSubir(versao)}`,
    };
  }
  return { nada: `A tag ${tag} já existe; nada a fazer.` };
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const linhas = (texto) => texto.split('\n').filter(Boolean);
const pacoteEm = (ref) => JSON.parse(git('show', `${ref}:package.json`));

function mudouDesde(ref) {
  const arquivos = linhas(git('diff', '--name-only', '--no-renames', ref, 'HEAD', '--', ...ENTREGUE));
  if (oQueOPacoteExporta(pacoteEm(ref)) !== oQueOPacoteExporta(pacoteEm('HEAD'))) arquivos.push('package.json');
  return arquivos;
}

function semCommit() {
  const caminhos = [...ENTREGUE, 'package.json'];
  return [
    ...linhas(git('diff', '--name-only', '--no-renames', 'HEAD', '--', ...caminhos)),
    ...linhas(git('ls-files', '--others', '--exclude-standard', '--', ...caminhos)),
  ];
}

function falhar(mensagem) {
  const texto = mensagem.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.error(process.env.GITHUB_ACTIONS || process.env.GITHUB_OUTPUT ? `::error title=Versão do pacote::${texto}` : mensagem);
  process.exitCode = 1;
}

function principal([comando, base = 'origin/main']) {
  const versao = pacoteEm('HEAD').version;
  const tags = linhas(git('tag', '--list'));
  if (comando === 'pr') {
    const pendentes = semCommit();
    if (pendentes.length) {
      console.warn(`Aviso: há mudança sem commit em ${listar(pendentes)}. Esta conferência só olha o que já está no commit.`);
    }
    const origem = git('merge-base', base, 'HEAD');
    const erro = conferirPr({ versaoBase: pacoteEm(origem).version, versao, mudou: mudouDesde(origem), tags });
    if (erro) return falhar(erro);
    console.log(`Versão ${versao}: certa para o que este PR muda.`);
  } else if (comando === 'marcar') {
    const tagsNaHistoria = linhas(git('tag', '--list', '--merged', 'HEAD'));
    const tag = `v${versao}`;
    const mudou = tags.includes(tag) ? mudouDesde(`refs/tags/${tag}`) : [];
    const r = decidirMarca({ versao, tags, tagsNaHistoria, mudou });
    if (r.erro) return falhar(r.erro);
    if (r.nada) return console.log(r.nada);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `tag=${r.tag}\n`);
    console.log(`Falta a tag ${r.tag}.`);
  } else {
    throw new Error('Uso: node scripts/versao.mjs pr [base, padrão origin/main] | marcar');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    principal(process.argv.slice(2));
  } catch (erro) {
    falhar(erro.message);
  }
}
