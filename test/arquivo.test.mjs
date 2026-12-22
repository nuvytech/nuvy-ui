import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const semComentarios = (p) => readFileSync(join(raiz, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tema = semComentarios('dist/nuvytech/tema.css');
const layout = semComentarios('layout/layout.css');
const BOTOES = ['::file-selector-button', '::-webkit-file-upload-button'];
// Seletores (o que vem antes de "{") com o botão do campo de arquivo.
const seletores = (css) => [...css.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => BOTOES.some((b) => s.includes(b)));
const corpo = (css, seletor) => {
  const i = css.indexOf(`\n${seletor} {`);
  return i < 0 ? '' : css.slice(i, css.indexOf('}', i));
};

for (const [nome, css] of [['tema.css', tema], ['layout.css', layout]]) {
  test(`${nome}: o botão do campo de arquivo sai com o nome padrão e com o -webkit-, em regras separadas`, () => {
    const sels = seletores(css);
    assert.ok(sels.length >= 8, 'esperava regras de base, mouse em cima, foco e desabilitado');
    for (const s of sels) assert.ok(!(s.includes(BOTOES[0]) && s.includes(BOTOES[1])), `os dois pseudo-elementos num seletor só: ${s}`);
    const padrao = sels.filter((s) => s.includes(BOTOES[0]));
    const webkit = sels.filter((s) => s.includes(BOTOES[1])).map((s) => s.replaceAll(BOTOES[1], BOTOES[0]));
    assert.deepEqual(webkit, padrao, 'cada regra de ::file-selector-button tem a gêmea -webkit-');
    for (const s of padrao) assert.equal(corpo(css, s.replaceAll(BOTOES[0], BOTOES[1])), corpo(css, s).replaceAll(BOTOES[0], BOTOES[1]), `corpo diferente em ${s}`);
  });

  test(`${nome}: o botão do campo de arquivo tem mouse em cima, foco visível e desabilitado`, () => {
    const sels = seletores(css).join('\n');
    assert.match(sels, /:(enabled|where\(:enabled\)):hover::file-selector-button/);
    assert.match(sels, /:focus-visible::file-selector-button/);
    assert.match(sels, /:disabled::file-selector-button/);
  });
}

test('tema.css: as regras do campo de arquivo ficam fora de camada, para vencer os utilitários file: do hlmInput', () => {
  const ini = tema.indexOf('@layer base {');
  let nivel = 0;
  let fim = ini;
  for (let i = tema.indexOf('{', ini); i < tema.length; i++) {
    if (tema[i] === '{') nivel++;
    if (tema[i] === '}' && --nivel === 0) {
      fim = i;
      break;
    }
  }
  assert.ok(!tema.slice(ini, fim).includes('file-selector-button'), 'regra do arquivo dentro de @layer base');
  assert.ok(tema.indexOf('::file-selector-button') > fim);
});

test('tema.css: botão do arquivo como o de contorno da spartan (h-9, raio do controle) e o campo hlmInput sem caixa', () => {
  const base = corpo(tema, "input[type='file']::file-selector-button");
  assert.match(base, /height: 2\.25rem/);
  assert.match(base, /border: 1px solid var\(--border\)/);
  assert.match(base, /border-radius: calc\(var\(--radius\) \* 0\.8\)/);
  assert.match(corpo(tema, ".dark input[type='file']::file-selector-button"), /border-color: var\(--input\)/);
  const campo = corpo(tema, "input[type='file'][data-slot='input']");
  assert.match(campo, /border-width: 0/);
  assert.match(campo, /padding: 0/);
  // Largura, altura e display ficam com o projeto (sr-only e hidden continuam valendo).
  assert.doesNotMatch(campo + corpo(tema, "input[type='file']"), /(^|\s)(width|height|display):/m);
});

test('layout.css: botão do arquivo na altura dos controles, com a cara do secundário', () => {
  const base = corpo(layout, ".nv-pagina input[type='file']::file-selector-button");
  assert.match(base, /height: var\(--nv-controle\)/);
  assert.match(base, /border-radius: var\(--nv-raio-controle\)/);
  assert.match(base, /color: var\(--primary\)/);
  assert.match(base, /background: var\(--card\)/);
  assert.match(base, /border: 1px solid var\(--input\)/);
  assert.match(corpo(layout, ".nv-pagina input[type='file'].nv-entrada"), /border: 0/);
});

// Especificidade (a, b, c) de um seletor simples como os do campo de arquivo: :where() não conta e o
// pseudo-elemento conta como tipo.
const especificidade = (sel) => {
  let s = sel.replace(/:where\([^)]*\)/g, '');
  const ids = (s.match(/#[\w-]+/g) || []).length;
  const elementos = (s.match(/::[\w-]+/g) || []).length;
  s = s.replace(/::[\w-]+/g, '');
  const classes = (s.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) || []).length;
  const tipos = (s.replace(/\.[\w-]+|\[[^\]]+\]|:[\w-]+|#[\w-]+/g, ' ').match(/[a-z][\w-]*/gi) || []).length;
  return [ids, classes, tipos + elementos];
};
const pesaMais = (x, y) => x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2];

test('layout.css: com o mouse em cima, o foco pelo teclado e a borda de erro do botão de arquivo continuam valendo', () => {
  for (const botao of BOTOES) {
    const sels = seletores(layout).filter((s) => s.includes(botao));
    const posicao = (s) => layout.indexOf(`\n${s} {`);
    const mouse = sels.find((s) => s.includes(':hover'));
    assert.ok(mouse, 'sem regra de mouse em cima');
    for (const outra of [sels.find((s) => s.includes(':focus-visible')), sels.find((s) => s.includes('nv-entrada--invalida'))]) {
      assert.ok(outra, 'sem regra de foco ou de erro');
      assert.ok(!pesaMais(especificidade(mouse), especificidade(outra)), `${mouse} pesa mais que ${outra}`);
      assert.ok(posicao(mouse) < posicao(outra), `${outra} precisa vir depois de ${mouse}`);
    }
  }
});

test('especificidade: conta classe, atributo e pseudo-classe; :where() não conta', () => {
  assert.deepEqual(especificidade(".nv-pagina input[type='file']:enabled:hover::file-selector-button"), [0, 4, 2]);
  assert.deepEqual(especificidade(".nv-pagina input[type='file']:where(:enabled):hover::file-selector-button"), [0, 3, 2]);
  assert.deepEqual(especificidade(".nv-pagina input[type='file']:focus-visible::file-selector-button"), [0, 3, 2]);
});
