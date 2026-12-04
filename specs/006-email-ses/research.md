# Research: E-mail real pelo Amazon SES

## R1. API do SES

- **Decision**: SESv2 `SendEmailCommand` com `Content.Simple` (`Subject`, `Body.Html`, `Body.Text`, todos com
  `Charset: 'UTF-8'`), `FromEmailAddress = MAIL_FROM`, `Destination.ToAddresses = [to]`.
- **Rationale**: é o que o plano do projeto pede; `Simple` cobre HTML + texto sem montar MIME.
- **Alternatives**: SESv1 `SendEmail` (legado); SMTP do SES pelo Nodemailer (exigiria credenciais SMTP
  separadas e não usa o SDK).

## R2. Credenciais

- **Decision**: `SESv2Client({ region: AWS_REGION, credentials: { accessKeyId, secretAccessKey } })` com os
  valores validados do `.env`; nada de cadeia padrão de credenciais (perfil, SSO).
- **Rationale**: execução local com um usuário IAM só com `ses:SendEmail`; explícito evita usar sem querer
  outra credencial da máquina.
- **Alternatives**: cadeia padrão do SDK (pegaria `~/.aws` do responsável, com mais permissões).

## R3. Validação do ambiente

- **Decision**: `MAIL_DRIVER` `smtp|ses`; `AWS_REGION` padrão `us-east-2`; `AWS_ACCESS_KEY_ID` e
  `AWS_SECRET_ACCESS_KEY` opcionais, sem espaço em branco, e obrigatórias (mensagem por variável) quando
  `MAIL_DRIVER=ses`, via `superRefine` no schema Zod existente.
- **Rationale**: FR-003 e a mensagem única que `validateEnv` já monta.

## R4. Falhas

- **Decision**: o adaptador só lança o erro do SDK; o `SafeMailSender` já tenta de novo, loga
  `Falha ao enviar "<assunto>" para <to>: <motivo>` e devolve `false`. O motivo vem de `message`/`name` do erro
  do SDK, que não contém credenciais.
- **Rationale**: FR-005/006/007 sem código novo de política.

## R5. Testes

- **Decision**: o adaptador recebe um cliente com `send(command)`; o teste passa um falso que guarda o
  `command.input` e outro que rejeita. Nenhum teste automático chama a AWS.
- **Rationale**: constituição V sem depender de rede nem de conta.

## R6. Verificação manual

- **Decision**: `POST /api/dev/test-mail` com `success@simulator.amazonses.com`, `bounce@…`, `complaint@…` e o
  e-mail do responsável; depois "Esqueci minha senha" com o próprio e-mail (critério de pronto).
- **Rationale**: simulador não afeta a reputação da conta; a rota de teste já existe.
