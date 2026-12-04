// Prova as regras de specs/001-fundacao/contracts/commit-message.md contra o commitlint.config.mjs.
import lint from '@commitlint/lint';
import load from '@commitlint/load';

const casos = [
  ['feat(mail): adiciona e-mail de teste', true],
  ['chore: configura husky', true],
  ['docs(specs): adiciona spec e plano da fundação', true],
  ['adicionei coisas', false],
  ['feat(banco): cria tabela', false],
  ['feat(mail): adiciona e-mail.', false],
  [`feat(mail): ${'x'.repeat(61)}`, false], // 73 caracteres
  ['feat(mail): x\n\nCo-Authored-By: Fulano <f@x.com>', false],
  ['feat(mail): x\n\nco-authored-by: Fulano <f@x.com>', false],
  [`chore: x\n\n${'y'.repeat(101)}`, false],
];

const config = await load({}, { cwd: process.cwd() });
const opcoes = {
  plugins: config.plugins,
  parserOpts: config.parserPreset?.parserOpts,
  defaultIgnores: config.defaultIgnores,
};

let falhas = 0;
for (const [mensagem, esperado] of casos) {
  const { valid, errors } = await lint(mensagem, config.rules, opcoes);
  const ok = valid === esperado;
  if (!ok) falhas++;
  const titulo = mensagem.split('\n')[0].slice(0, 50);
  const motivo = errors.map((e) => e.name).join(', ');
  console.log(
    `${ok ? '✓' : '✗'} ${esperado ? 'aceita ' : 'recusa '} ${titulo}${motivo ? `  (${motivo})` : ''}`,
  );
}

if (falhas) {
  console.error(`\n${falhas} caso(s) com resultado diferente do contrato`);
  process.exit(1);
}
console.log(`\n${casos.length} casos conforme o contrato`);
