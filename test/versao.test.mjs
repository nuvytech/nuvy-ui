import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comparar, conferirPr, decidirMarca, lerVersao, oQueOPacoteExporta, ultimaVersao } from '../scripts/versao.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(raiz, 'scripts', 'versao.mjs');

test('lerVersao só aceita X.Y.Z', () => {
  assert.deepEqual(lerVersao('1.11.0'), [1, 11, 0]);
  for (const ruim of ['1.11', 'v1.11.0', '1.11.0-beta', '01.2.3', '1.2.3\n', '1.2.3;ls', '', undefined, null, 1]) {
    assert.equal(lerVersao(ruim), null, String(ruim));
  }
});

test('comparar usa número, não texto (1.11.0 vem depois de 1.9.0)', () => {
  assert.ok(comparar('1.11.0', '1.9.0') > 0);
  assert.ok(comparar('1.9.0', '1.9.1') < 0);
  assert.equal(comparar('2.0.0', '2.0.0'), 0);
});

test('ultimaVersao ignora tag que não é vX.Y.Z', () => {
  assert.equal(ultimaVersao(['v1.9.0', 'v1.11.0', 'v1.4.2', 'v9', 'teste']), '1.11.0');
  assert.equal(ultimaVersao([]), null);
});

test('oQueOPacoteExporta ignora versão, descrição, scripts e devDependencies', () => {
  const base = { name: 'nuvy-ui', version: '1.0.0', type: 'module' };
  const igual = { ...base, version: '2.0.0', description: 'x', scripts: { a: 'b' }, devDependencies: { c: '1' } };
  assert.equal(oQueOPacoteExporta(base), oQueOPacoteExporta(igual));
  assert.notEqual(oQueOPacoteExporta(base), oQueOPacoteExporta({ ...base, exports: { '.': './tokens.mjs' } }));
});

const pr = (o) => conferirPr({ versaoBase: '1.11.0', versao: '1.11.0', mudou: [], tags: ['v1.9.0', 'v1.11.0'], ...o });

test('PR: sem mudança no que os produtos recebem, a versão pode ficar', () => {
  assert.equal(pr({}), null);
});

test('PR: mudou o que os produtos recebem sem subir a versão, falha dizendo o que fazer', () => {
  const erro = pr({ mudou: ['dist/nuvytech/tema.css', 'tokens.mjs'] });
  assert.match(erro, /dist\/nuvytech\/tema\.css/);
  assert.match(erro, /continua 1\.11\.0/);
  assert.match(erro, /1\.11\.1/);
  assert.match(erro, /1\.12\.0/);
  assert.match(erro, /npm run gerar/);
});

test('PR: com muitos arquivos, a mensagem mostra os primeiros e quantos faltam', () => {
  const erro = pr({ mudou: Array.from({ length: 9 }, (_, i) => `dist/${i}.css`) });
  assert.match(erro, /e mais 4/);
  assert.doesNotMatch(erro, /dist\/8\.css/);
});

test('PR: versão subida passa', () => {
  assert.equal(pr({ versao: '1.11.1', mudou: ['tokens.mjs'] }), null);
  assert.equal(pr({ versao: '1.12.0', mudou: ['tokens.mjs'] }), null);
});

test('PR: versão inválida, menor que a da main ou já marcada, falha', () => {
  assert.match(pr({ versao: '1.12' }), /não é uma versão válida/);
  assert.match(pr({ versao: '1.10.0' }), /menor que a da main \(1\.11\.0\)/);
  assert.match(pr({ versaoBase: '1.9.0', versao: '1.10.0', mudou: ['tokens.mjs'] }), /última marcada \(1\.11\.0\)/);
  assert.match(pr({ versaoBase: '1.9.0', versao: '1.11.0', mudou: ['tokens.mjs'] }), /última marcada \(1\.11\.0\)/);
});

const marca = (o) =>
  decidirMarca({ versao: '1.11.0', tags: ['v1.6.0', 'v1.9.0'], tagsNaHistoria: ['v1.6.0', 'v1.9.0'], mudou: [], ...o });

test('main: marca a versão que ainda não tem tag', () => {
  assert.deepEqual(marca({}), { tag: 'v1.11.0' });
  assert.deepEqual(marca({ tags: [], tagsNaHistoria: [] }), { tag: 'v1.11.0' });
});

test('main: tag que já existe fica como está', () => {
  const tags = ['v1.9.0', 'v1.11.0'];
  const r = marca({ tags, tagsNaHistoria: tags });
  assert.equal(r.tag, undefined);
  assert.match(r.nada, /v1\.11\.0 já existe/);
});

test('main: versão inválida ou menor que a última, falha', () => {
  assert.match(marca({ versao: '1.11.0-rc.1' }).erro, /não é uma versão válida/);
  assert.match(marca({ versao: '1.8.0' }).erro, /menor que a última marcada \(1\.9\.0\)/);
  assert.match(marca({ versao: '1.6.0' }).erro, /menor que a última marcada \(1\.9\.0\)/);
});

test('main: tag existe mas o conteúdo mudou depois dela, falha em vez de mover a tag', () => {
  const tags = ['v1.9.0', 'v1.11.0'];
  const r = marca({ tags, tagsNaHistoria: tags, mudou: ['layout/layout.css'] });
  assert.match(r.erro, /layout\/layout\.css/);
  assert.match(r.erro, /v1\.11\.0/);
  assert.equal(r.tag, undefined);
});

test('main: reexecutar um commit antigo não reclama da tag feita depois dele', () => {
  const r = marca({ versao: '1.9.0', tags: ['v1.9.0', 'v1.11.0'], tagsNaHistoria: ['v1.9.0'] });
  assert.match(r.nada, /v1\.9\.0 já existe/);
});

// Só as pastas criadas por este arquivo; são apagadas no fim.
const pastas = [];
function pastaTemporaria() {
  const pasta = mkdtempSync(join(tmpdir(), 'nuvy-ui-versao-'));
  pastas.push(pasta);
  return pasta;
}
after(() => {
  for (const pasta of pastas) rmSync(pasta, { recursive: true, force: true });
});

// Repositório de mentira, para conferir a leitura do git de ponta a ponta.
function repositorio() {
  const pasta = pastaTemporaria();
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=Teste', '-c', 'user.email=teste@exemplo.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { cwd: pasta, stdio: 'pipe' });
  const gravar = (caminho, texto) => {
    mkdirSync(dirname(join(pasta, caminho)), { recursive: true });
    writeFileSync(join(pasta, caminho), texto);
  };
  const versao = (v, extra = {}) => gravar('package.json', JSON.stringify({ name: 'x', version: v, ...extra }));
  const commit = (m) => { git('add', '-A'); git('commit', '-qm', m); };
  const rodar = (...args) => {
    const saida = join(pasta, '.git', 'saida.txt');
    writeFileSync(saida, '');
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: pasta, encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: saida } });
    return { codigo: r.status, texto: r.stdout + r.stderr, saida: readFileSync(saida, 'utf8') };
  };
  git('init', '-q', '-b', 'main');
  versao('1.0.0');
  gravar('dist/tema.css', 'a');
  gravar('README.md', 'a');
  commit('inicio');
  git('tag', 'v1.0.0');
  return { pasta, git, gravar, versao, commit, rodar };
}

test('git: o PR só falha quando muda o que os produtos recebem', () => {
  const r = repositorio();
  r.git('checkout', '-qb', 'ramo');
  r.gravar('README.md', 'b');
  r.commit('docs');
  assert.equal(r.rodar('pr', 'main').codigo, 0);

  r.gravar('dist/tema.css', 'b');
  r.commit('tema');
  const falha = r.rodar('pr', 'main');
  assert.equal(falha.codigo, 1);
  assert.match(falha.texto, /::error title=Versão do pacote::.*dist\/tema\.css/);

  r.versao('1.0.1');
  r.commit('versao');
  assert.equal(r.rodar('pr', 'main').codigo, 0);
});

test('git: mudar o que o package.json exporta também pede versão', () => {
  const r = repositorio();
  r.git('checkout', '-qb', 'ramo');
  r.versao('1.0.0', { exports: { '.': './dist/tema.css' } });
  r.commit('exports');
  assert.match(r.rodar('pr', 'main').texto, /package\.json/);
});

test('git: na main, só entrega a tag quando a versão é nova', () => {
  const r = repositorio();
  assert.deepEqual([r.rodar('marcar').codigo, r.rodar('marcar').saida], [0, '']);
  r.gravar('dist/tema.css', 'b');
  r.commit('tema sem versão');
  assert.deepEqual([r.rodar('marcar').codigo, r.rodar('marcar').saida], [1, '']);
  r.versao('1.1.0');
  r.commit('versao');
  assert.deepEqual([r.rodar('marcar').codigo, r.rodar('marcar').saida], [0, 'tag=v1.1.0\n']);
  r.versao('0.9.0');
  r.commit('volta');
  assert.deepEqual([r.rodar('marcar').codigo, r.rodar('marcar').saida], [1, '']);
});

test('git: base que não existe falha, nunca passa calada', () => {
  const r = repositorio();
  assert.notEqual(r.rodar('pr', 'nao-existe').codigo, 0);
  assert.notEqual(r.rodar('outra-coisa').codigo, 0);
});

test('main: tag fora da história com conteúdo diferente falha; com o mesmo conteúdo, nada a fazer', () => {
  const fora = { tags: ['v1.9.0', 'v1.11.0'], tagsNaHistoria: ['v1.9.0'] };
  assert.match(marca({ ...fora, mudou: ['tokens.mjs'] }).erro, /tokens\.mjs.*v1\.11\.0/);
  assert.match(marca(fora).nada, /v1\.11\.0 já existe/);
});

test('git: conferir o PR avisa de mudança sem commit no que é entregue ou no package.json', () => {
  const r = repositorio();
  assert.doesNotMatch(r.rodar('pr', 'main').texto, /sem commit/);

  r.gravar('README.md', 'b');
  assert.doesNotMatch(r.rodar('pr', 'main').texto, /sem commit/);

  r.gravar('dist/tema.css', 'b');
  r.gravar('layout/novo.css', 'a');
  r.versao('1.0.1');
  const aviso = r.rodar('pr', 'main');
  assert.equal(aviso.codigo, 0);
  assert.match(aviso.texto, /sem commit/);
  for (const arquivo of ['dist/tema.css', 'layout/novo.css', 'package.json']) assert.ok(aviso.texto.includes(arquivo), arquivo);
  assert.ok(!aviso.texto.includes('README.md'));

  r.git('add', 'dist/tema.css');
  assert.match(r.rodar('pr', 'main').texto, /sem commit.*dist\/tema\.css/);
});

// O passo "Criar a tag" do ci.yml, rodado de verdade com um "gh" de mentira.
const passo = readFileSync(join(raiz, '.github', 'workflows', 'ci.yml'), 'utf8')
  .replace(/\r/g, '')
  .split('- name: Criar a tag\n')[1]
  .split('run: |\n')[1]
  .split('\n')
  .map((linha) => linha.slice(10))
  .join('\n');
// No Windows, "bash" solto é o do WSL: usar o que vem com o Git.
const bash =
  process.platform === 'win32'
    ? join(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '..', '..', '..', 'bin', 'bash.exe')
    : 'bash';

// gh: o que o "gh" de mentira faz. depois: commit novo na origem, feito após o checkout desta execução.
function criarTag({ gh, depois }) {
  const origem = repositorio();
  origem.versao('1.1.0');
  origem.commit('versao');
  const clone = pastaTemporaria();
  execFileSync('git', ['clone', '-q', origem.pasta, clone], { stdio: 'pipe' });
  mkdirSync(join(clone, 'scripts'));
  writeFileSync(join(clone, 'scripts', 'versao.mjs'), readFileSync(SCRIPT));
  depois?.(origem);
  const resumo = join(clone, '.git', 'resumo.txt');
  writeFileSync(resumo, '');
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: clone, encoding: 'utf8' }).trim();
  const r = spawnSync(bash, ['--noprofile', '--norc', '-e', '-c', `gh() { ${gh}; }\n${passo}`], {
    cwd: clone,
    encoding: 'utf8',
    env: {
      ...process.env,
      TAG: 'v1.1.0',
      GH_TOKEN: 'falso',
      GITHUB_SHA: sha,
      GITHUB_REPOSITORY: 'teste/teste',
      GITHUB_ACTIONS: 'true',
      GITHUB_STEP_SUMMARY: resumo,
      ORIGEM: origem.pasta,
      TMPDIR: join(clone, '.git'),
    },
  });
  return { codigo: r.status, texto: r.stdout + r.stderr, resumo: readFileSync(resumo, 'utf8') };
}

// Outra execução cria a tag na origem e o POST desta falha.
const outraCriou = 'git -C "$ORIGEM" -c tag.gpgsign=false tag "$TAG"; return 1';

test('CI: POST que dá certo registra a tag no resumo', () => {
  const r = criarTag({ gh: 'return 0' });
  assert.equal(r.codigo, 0, r.texto);
  assert.match(r.resumo, /v1\.1\.0/);
});

test('CI: POST falha e a tag já existe com o mesmo conteúdo, termina verde', () => {
  const mesmo = criarTag({ gh: outraCriou });
  assert.equal(mesmo.codigo, 0, mesmo.texto);
  assert.equal(mesmo.resumo, '');
  const soDocs = criarTag({
    gh: outraCriou,
    depois: (o) => {
      o.gravar('README.md', 'b');
      o.commit('docs');
    },
  });
  assert.equal(soDocs.codigo, 0, soDocs.texto);
});

test('CI: POST falha e a tag existe com outro conteúdo, falha com a mensagem do script', () => {
  const r = criarTag({
    gh: outraCriou,
    depois: (o) => {
      o.gravar('dist/tema.css', 'b');
      o.commit('tema sem versão');
    },
  });
  assert.equal(r.codigo, 1, r.texto);
  assert.match(r.texto, /::error title=Versão do pacote::.*dist\/tema\.css/);
});

test('CI: POST falha e a tag continua faltando, falha', () => {
  const r = criarTag({ gh: 'return 1' });
  assert.equal(r.codigo, 1, r.texto);
  assert.match(r.texto, /::error title=Versão do pacote::.*v1\.1\.0/);
});

test('CI: o passo nunca força nem move tag', () => {
  assert.doesNotMatch(passo, /--force|force=|PATCH|DELETE|git (-\S+ )*push/);
});
