## CI

- Não edite os workflows padrão (rota, segurança, cancelar execuções velhas, rerun, revisão do
  Claude, conformidade, Dependabot). Mudanças de CI vão no `nuvytech/nuvy-ci` (ver `CI-PADRAO.md`
  lá); aqui ficam só os comandos do produto (testes, build), passados como inputs ou scripts deste
  repositório.
- Os workflows chamam o nuvy-ci sempre por `@v1`, nunca por SHA ou branch. A `v1` anda sozinha
  depois que a CI do nuvy-ci e o ensaio do canário passam.
- Não crie variáveis de repositório `CI_*` nem `*_RUNNER`: os rótulos vêm das variáveis da
  organização. A auditoria semanal do nuvy-ci aponta qualquer desvio.
- O job "Conformidade da CI" falha o PR que mexe em `.github/` fora do padrão. Exceção só com
  justificativa em `.github/ci-excecoes.txt` (`tipo | arquivo | justificativa`).

### Exceção deste repositório (público)

O nuvy-ui é público e o nuvy-ci é privado: o GitHub não deixa um repositório público chamar workflow
reutilizável de um privado. Por isso `ci.yml` (testes do produto) e `seguranca.yml` (cópia do
`seguranca.yml` do nuvy-ci) ficam aqui por inteiro, e não há `revisao-claude.yml`. As exceções estão
em `.github/ci-excecoes.txt`. Mudou o padrão de segurança no nuvy-ci? Replique aqui o mesmo conteúdo,
sem criar lógica própria. Se o nuvy-ci virar público (ou este repo, privado), troque pelos chamadores
`@v1` de `nuvy-ci/modelos/` e apague as exceções.
