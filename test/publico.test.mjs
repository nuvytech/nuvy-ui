// O nuvy-ui é público: nada de caminho do computador de quem trabalha nele (nome de usuário, pastas) nos arquivos
// versionados. Achado app-ui-orq-10 da auditoria de 29/12/2026 (caminho do Windows numa spec).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const CAMINHO_LOCAL = /[A-Za-z]:[\\/]+Users[\\/]|\/home\/[a-z][a-z0-9_-]*\/|\/Users\/[A-Za-z][A-Za-z0-9_-]*\/|wsl\.localhost/;

test('arquivos versionados não citam caminho local de computador', () => {
  const arquivos = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split('\n')
    .filter((a) => a && /\.(md|mjs|js|json|css|html|ts|ya?ml|txt)$/.test(a));
  const achados = [];
  for (const arq of arquivos) {
    readFileSync(arq, 'utf8')
      .split('\n')
      .forEach((linha, i) => {
        if (CAMINHO_LOCAL.test(linha)) achados.push(`${arq}:${i + 1}`);
      });
  }
  assert.deepEqual(achados, []);
});
