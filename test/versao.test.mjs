import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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

// Repositório de mentira, para conferir a leitura do git de ponta a ponta.
function repositorio() {
  const pasta = mkdtempSync(join(tmpdir(), 'nuvy-ui-versao-'));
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
  return { git, gravar, versao, commit, rodar };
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
