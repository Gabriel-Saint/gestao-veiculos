---
description: 'Lista de tarefas da feature 006-email-ses'
---

# Tasks: E-mail real pelo Amazon SES

**Input**: Design documents from `specs/006-email-ses/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V). Testes vêm antes da implementação.

**Organization**: US1 = e-mails saem pelo SES (critério de pronto), US2 = configuração segura, US3 = falha
não derruba nada.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- Caminhos: `apps/api/src/...` abreviado como `api/...`

---

## Phase 1: Setup

- [x] T001 Conferir `@aws-sdk/client-sesv2` em `apps/api/package.json` (já instalado na fundação); nenhuma
      dependência nova

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 Testar em `api/shared/infrastructure/config.spec.ts`: `MAIL_DRIVER=ses` sem `AWS_ACCESS_KEY_ID` e
      `AWS_SECRET_ACCESS_KEY` recusa listando as duas ("obrigatória com MAIL_DRIVER=ses"); `smtp` sem elas
      sobe; `AWS_REGION` padrão `us-east-2`; chave com espaço é recusada; `MAIL_DRIVER=outro` é recusado
- [x] T003 Implementar em `api/shared/infrastructure/config.ts`: `MAIL_DRIVER` `smtp|ses`, `AWS_REGION`
      (padrão `us-east-2`), `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` opcionais sem espaço e obrigatórias com
      `ses` (`superRefine`), até T002 passar

**Checkpoint**: `npm test -w api` passa; nada muda com `smtp`.

---

## Phase 3: User Story 1 - E-mails chegam via SES (Priority: P1) 🎯 Critério de pronto

**Goal**: com `MAIL_DRIVER=ses`, toda mensagem sai pelo `SendEmailCommand` do SESv2.

**Independent Test**: cliente falso recebe `FromEmailAddress`, destinatário, assunto, HTML e texto em UTF-8.

- [x] T004 [P] [US1] Testar `SesMailSender` em `api/modules/mail/infrastructure/ses-mail-sender.spec.ts`
      com cliente falso: manda um `SendEmailCommand` com `FromEmailAddress = from`,
      `Destination.ToAddresses = [to]`, `Content.Simple` com `Subject`, `Body.Html` e `Body.Text` e
      `Charset: 'UTF-8'` (acentos preservados); erro do cliente é repassado
- [x] T005 [US1] Criar `api/modules/mail/infrastructure/ses-mail-sender.ts` (recebe `{ send(command) }` e o
      remetente) até T004 passar
- [x] T006 [US1] Em `mail-sender.factory.ts`, `case 'ses'` monta `SESv2Client({ region, credentials })` e
      devolve `SafeMailSender(SesMailSender)`; caso novo em `mail-sender.factory.spec.ts`; repassar `AWS_*` em
      `mail.module.ts`

---

## Phase 4: User Story 2 - Configuração segura (Priority: P1)

**Goal**: credenciais só no `.env` e roteiro claro.

**Independent Test**: `git grep` não acha chaves; `.env.example` com campos vazios.

- [x] T007 [P] [US2] Atualizar `apps/api/.env.example` (`MAIL_DRIVER` `smtp | ses`, `AWS_REGION=us-east-2`,
      `AWS_ACCESS_KEY_ID=`, `AWS_SECRET_ACCESS_KEY=` vazios) e conferir `.env` no `.gitignore`
- [x] T008 [US2] README: seção "Ligar o envio real (SES)" com política IAM mínima (`ses:SendEmail`),
      verificação do domínio, `.env`, teste com o simulador (`success@`, `bounce@`, `complaint@`) e com o
      próprio e-mail, critério de pronto e volta para `smtp`

---

## Phase 5: User Story 3 - Falha não derruba nada (Priority: P2)

**Goal**: erro do SES vira log sem segredo e `false` para o resumo de alertas.

**Independent Test**: `SafeMailSender(SesMailSender)` com cliente que rejeita devolve `false` após 2 tentativas.

- [x] T009 [US3] Caso em `ses-mail-sender.spec.ts`: `SafeMailSender` envolvendo `SesMailSender` com cliente
      que rejeita (`MessageRejected`) devolve `false`, tenta 2 vezes e não lança; a mensagem de log traz o motivo e não contém a chave de
      acesso nem o corpo do e-mail (FR-006)

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T010 [P] Rodar `npm run lint -w api` e `npx prettier --check .` sem erros
- [x] T011 Rodar `npm test` na raiz e `ng build` do front, tudo verde
- [ ] T012 Com o SES configurado: roteiro de `quickstart.md` (simulador, próprio e-mail, reset de senha via SES,
      chave inválida), anotando o resultado em "Validação"
- [ ] T013 Mudar o status para `Implemented` em `specs/006-email-ses/spec.md` depois da T012

---

## Dependencies & Execution Order

- T001 → T002 → T003 → histórias.
- US1: T004 → T005 → T006. US2 (T007, T008) independe de US1. US3 (T009) depende de T005.
- Polish no fim; T012–T013 ficam com o usuário (precisam da conta AWS).

## Implementation Strategy

1. Fundação (config) + US1: adaptador e fábrica.
2. US2 e US3: documentação e garantia de falha.
3. Polish; validação manual com o SES fica com o usuário.
