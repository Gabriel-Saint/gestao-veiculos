# Implementation Plan: E-mail real pelo Amazon SES

**Branch**: `006-email-ses` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-email-ses/spec.md`

## Summary

Novo adaptador de saída `SesMailSender` para a porta `MailSender`, usando `SendEmailCommand` do SESv2
(`@aws-sdk/client-sesv2`, já instalado) na região `us-east-2`. A fábrica `createMailSender` passa a aceitar
`MAIL_DRIVER=ses` e continua envolvendo o adaptador no `SafeMailSender` (retentativa + log, devolve `false`
na falha). A validação de ambiente ganha `AWS_REGION`, `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY`,
obrigatórias só com `ses`. Nenhuma tela, rota ou tabela nova; README e `.env.example` ganham o roteiro do SES.

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: `@aws-sdk/client-sesv2` (já no `package.json` da API). Nenhuma nova.

**Storage**: nenhuma mudança.

**Testing**: Vitest. `SesMailSender` com um cliente falso que captura o comando (sem rede); fábrica escolhe o
adaptador; `validateEnv` com e sem `ses`. Envio real só à mão (simulador e e-mail do responsável).

**Target Platform**: API local; SES em `us-east-2`.

**Project Type**: web application (API + SPA) em monorepo; só a API muda.

**Performance Goals**: um `SendEmail` por mensagem; sem fila.

**Constraints**: credenciais só no `.env` (ignorado); log de falha sem credenciais nem corpo; padrão continua
`smtp`.

**Scale/Scope**: 1 adaptador, 1 fábrica, 3 variáveis de ambiente, README.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                       | Status |
| ------------------------ | ----------------------------------------------------------------------------------------- | ------ |
| I. Hexagonal             | `SesMailSender` é só um adaptador da porta `MailSender`; domínio e casos de uso não mudam | ✅     |
| II. Front moderno        | Sem mudança no front                                                                      | ✅     |
| III. Dados por frota     | Sem mudança                                                                               | ✅     |
| IV. E-mail só pela porta | Continua tudo pela `MailSender`, escolhida por `MAIL_DRIVER`, sempre com `SafeMailSender` | ✅     |
| V. Testes                | Adaptador testado com cliente falso; fábrica e validação de ambiente com testes           | ✅     |
| VI. Segurança            | IAM só `ses:SendEmail`; chaves no `.env` fora do Git; log sem segredo                     | ✅     |
| VII. Simplicidade        | SDK oficial, sem fila nem tratamento de bounce; Mailpit continua o padrão local           | ✅     |

**Pós-design (Phase 1)**: reavaliado após `contracts/mail-config.md`; nenhuma violação.

## Project Structure

### Documentation (this feature)

```text
specs/006-email-ses/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/mail-config.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── .env.example                                        # + AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
└── src/
    ├── shared/infrastructure/config.ts                 # MAIL_DRIVER smtp|ses; AWS_* obrigatórias com ses
    └── modules/mail/infrastructure/
        ├── ses-mail-sender.ts                          # SendEmailCommand (SESv2)
        ├── mail-sender.factory.ts                      # case 'ses'
        └── mail.module.ts                              # repassa AWS_* à fábrica
README.md                                               # "Ligar o envio real (SES)"
```

**Structure Decision**: tudo no contexto `mail`, camada de infraestrutura; o cliente do SDK é injetado no
adaptador para os testes não tocarem a rede.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
