---
description: 'Lista de tarefas da feature 001-fundacao'
---

# Tasks: Fundação do projeto

**Input**: Design documents from `specs/001-fundacao/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos. A constituição (princípio V) exige teste para cada regra; o FR-006 e o SC-006 exigem
testes sem banco e sem Mailpit.

**Organization**: tarefas agrupadas por história de usuário (US1 = e-mail de teste, US2 = ambiente com um
comando, US3 = padrão de commits).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- **[Story]**: história de usuário (US1, US2, US3)
- Caminhos relativos à raiz do monorepo: `apps/api/`, `apps/web/`, `infra/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: monorepo, scaffolds e ferramentas. T001–T006 já foram entregues nos commits base da `main`.

- [x] T001 Criar o monorepo com npm workspaces (`apps/*`), scripts `dev`, `test`, `build`, `mailpit` em `package.json`, `.gitignore`, `.prettierrc`, `.prettierignore`, `.gitattributes` (commit `0dd678b`)
- [x] T002 Gerar `apps/api` com NestJS 12 (ESM + Vitest) e remover `@nestjs/observe`/`@nestjs/mau` de `apps/api/package.json`, `apps/api/src/main.ts` e `apps/api/src/app.module.ts` (commit `0dd678b`)
- [x] T003 Gerar `apps/web` com Angular 22 (zoneless, sem SSR, SCSS) e instalar `@angular/material`/`@angular/cdk` 22.3 em `apps/web/package.json` (commit `0dd678b`)
- [x] T004 Configurar `commitlint.config.mjs`, `.husky/commit-msg` e `.husky/pre-commit` com lint-staged (commit `f8fc9a8`)
- [x] T005 [P] Criar `infra/docker-compose.yml` com o Mailpit nas portas 1025/8025 e `restart: unless-stopped` (commit `903746c`)
- [x] T006 [P] Criar `infra/setup-db.sh <container> [superusuario]` idempotente, com o usuário `gestao` (`CREATEDB`) e os bancos `gestao_veiculos` e `gestao_veiculos_test` (commit `903746c`)
- [x] T007 [P] Criar `apps/api/.env.example` com `NODE_ENV=development`, `PORT=3000`, `DATABASE_URL=postgresql://gestao:gestao@localhost:5432/gestao_veiculos`, `JWT_SECRET=troque-isto-por-um-segredo-longo`, `APP_URL=http://localhost:4200`, `MAIL_DRIVER=smtp`, `MAIL_FROM=frota@gwcdigital.com.br`, `SMTP_HOST=localhost`, `SMTP_PORT=1025`
- [x] T008 [P] Criar `apps/web/proxy.conf.json` (`/api` → `http://localhost:3000`) e referenciar em `serve.options.proxyConfig` de `apps/web/angular.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: núcleo compartilhado da API e casca do front, usados pelas três histórias.

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

- [x] T009 [P] Criar `DomainError` (`code`, `message`, `kind`: `validation` | `not_found` | `conflict` | `unauthorized` | `forbidden` | `unprocessable`) em `apps/api/src/shared/domain/domain-error.ts`
- [x] T010 [P] Criar a porta `Clock` + símbolo `CLOCK` em `apps/api/src/shared/application/ports/clock.ts`, `SystemClock` em `apps/api/src/shared/infrastructure/system-clock.ts` e `FixedClock` em `apps/api/src/shared/testing/fixed-clock.ts`
- [x] T011 [P] Escrever `apps/api/src/shared/infrastructure/config.spec.ts`: aplica os padrões (`MAIL_DRIVER=smtp`, `SMTP_PORT=1025`), recusa `DATABASE_URL` ausente e `JWT_SECRET` com menos de 16 caracteres, e a mensagem cita o nome de cada variável inválida
- [x] T012 Implementar o schema Zod `validateEnv` e o tipo `Env` em `apps/api/src/shared/infrastructure/config.ts`, conforme a tabela "Env" do `data-model.md` (`MAIL_DRIVER` aceita só `smtp` nesta feature), até o T011 passar
- [x] T013 Implementar `PrismaService` (estende `PrismaClient` com `PrismaPg` a partir de `DATABASE_URL`, desconecta no `onModuleDestroy`) em `apps/api/src/shared/infrastructure/prisma.service.ts`
- [x] T014 [P] Implementar `DomainErrorFilter` (mapa `kind` → status do `contracts/http-api.md`, corpo `{ statusCode, code, message }`) em `apps/api/src/shared/infrastructure/domain-error.filter.ts`
- [x] T015 Criar o `SharedModule` global (exporta `PrismaService` e `CLOCK`) em `apps/api/src/shared/infrastructure/shared.module.ts`
- [x] T016 Ligar `ConfigModule.forRoot({ isGlobal: true, validate: validateEnv })` e `SharedModule` em `apps/api/src/app.module.ts`; em `apps/api/src/main.ts` usar o prefixo `api`, o `StandardSchemaValidationPipe` global, o `DomainErrorFilter` global e a porta lida do `ConfigService`
- [x] T017 [P] Aplicar o tema M3 com `mat.theme` (azure/blue, Roboto, densidade 0, `color-scheme: light dark`) em `apps/web/src/styles.scss` e carregar as fontes Roboto e Material Symbols em `apps/web/src/index.html`
- [x] T018 [P] Configurar `provideHttpClient(withFetch())` em `apps/web/src/app/app.config.ts` e criar `apps/web/src/app/layouts/layout-publico/` (`mat-toolbar` com o nome do sistema + `router-outlet`, `OnPush`)

**Checkpoint**: API sobe e valida a config; front abre com o tema.

---

## Phase 3: User Story 1 - E-mail de teste capturado localmente (Priority: P1) 🎯 MVP

**Goal**: `POST /api/dev/test-mail` coloca uma mensagem no Mailpit; falha de envio não derruba a API.

**Independent Test**: com a API em desenvolvimento e o Mailpit no ar, chamar a rota e ver a mensagem em
`http://localhost:8025` (quickstart, seção 3).

### Tests for User Story 1 ⚠️

> Escrever antes da implementação e ver falhar.

- [x] T019 [P] [US1] Testar o `SafeMailSender` em `apps/api/src/modules/mail/infrastructure/safe-mail-sender.spec.ts`: entrega depois de uma falha; nunca rejeita mesmo falhando sempre; chama o adaptador exatamente 2 vezes
- [x] T020 [P] [US1] Testar `createMailSender` em `apps/api/src/modules/mail/infrastructure/mail-sender.factory.spec.ts`: `MAIL_DRIVER=smtp` → `SafeMailSender` envolvendo `SmtpMailSender`
- [x] T021 [P] [US1] Testar os templates em `apps/api/src/modules/mail/application/templates/templates.spec.ts`: `testMail(to)` tem assunto "E-mail de teste" e corpos HTML e texto; `escapeHtml` neutraliza `<script>`
- [x] T022 [P] [US1] Testar a rota em `apps/api/test/dev-mail.e2e-spec.ts` (Supertest, `MAIL_SENDER` trocado por `FakeMailSender`, `PrismaService` simulado): `{to}` válido → 202 e a mensagem é registrada; sem corpo → 202 para `dev@localhost`; `to` inválido → 400; `NODE_ENV=production` → 404

### Implementation for User Story 1

- [x] T023 [P] [US1] Criar a porta `MailSender`, `MailMessage` (`to`, `subject`, `html`, `text`) e o símbolo `MAIL_SENDER` em `apps/api/src/modules/mail/application/ports/mail-sender.ts`, conforme `contracts/mail-sender.md`
- [x] T024 [P] [US1] Criar `escapeHtml`, `layout` e `button` em `apps/api/src/modules/mail/application/templates/layout.ts` e `testMail(to)` em `apps/api/src/modules/mail/application/templates/test-mail.ts`
- [x] T025 [P] [US1] Implementar `SmtpMailSender` (Nodemailer, `secure: false`, remetente `MAIL_FROM`) em `apps/api/src/modules/mail/infrastructure/smtp-mail-sender.ts`
- [x] T026 [P] [US1] Implementar `FakeMailSender` (`sent[]`, `failNext`, `last()`, `tokenFor(to)`) em `apps/api/src/modules/mail/infrastructure/fake-mail-sender.ts`
- [x] T027 [US1] Implementar `SafeMailSender` (2 tentativas, intervalo configurável com padrão de 1000 ms, `Logger('Mail')` no sucesso e na falha, nunca lança) em `apps/api/src/modules/mail/infrastructure/safe-mail-sender.ts`
- [x] T028 [US1] Implementar `createMailSender(env)` em `apps/api/src/modules/mail/infrastructure/mail-sender.factory.ts`, sempre devolvendo o adaptador envolto em `SafeMailSender`
- [x] T029 [P] [US1] Implementar `DevOnlyGuard` (lança `NotFoundException` quando `NODE_ENV !== 'development'`) em `apps/api/src/shared/infrastructure/dev-only.guard.ts`
- [x] T030 [US1] Implementar `DevMailController` (`POST /dev/test-mail`, `@HttpCode(202)`, `@UseGuards(DevOnlyGuard)`, corpo `z.object({ to: z.string().email().default('dev@localhost') })`, resposta `{ sent: true, to }`) em `apps/api/src/modules/mail/infrastructure/dev-mail.controller.ts`
- [x] T031 [US1] Criar o `MailModule` global (provider `MAIL_SENDER` via `createMailSender` com `ConfigService`, controller de dev) em `apps/api/src/modules/mail/infrastructure/mail.module.ts` e importar em `apps/api/src/app.module.ts`

**Checkpoint**: US1 testável sozinha. `npm test -w api` e `npm run test:e2e -w api` passam sem banco e sem Mailpit.

---

## Phase 4: User Story 2 - Ambiente local com um comando (Priority: P2)

**Goal**: `npm run dev` sobe API e front; o front mostra o estado da API e do banco pela mesma origem.

**Independent Test**: quickstart, seções 1 e 2.

### Tests for User Story 2 ⚠️

- [ ] T032 [P] [US2] Testar o health em `apps/api/test/health.e2e-spec.ts` com `PrismaService` simulado: `$queryRaw` resolve → 200 `{ status: 'ok', database: 'up' }`; rejeita → 503 `{ status: 'degraded', database: 'down' }`
- [ ] T033 [P] [US2] Testar a página inicial em `apps/web/src/app/pages/inicio/inicio.spec.ts` com `provideHttpClientTesting`: renderiza "API: ok · banco: up" para a resposta 200 e uma mensagem de indisponível para o erro

### Implementation for User Story 2

- [ ] T034 [US2] Implementar `HealthController` (`GET /health`, roda `SELECT 1` via `PrismaService.$queryRaw`, devolve 200 ou 503 conforme `contracts/http-api.md`) em `apps/api/src/shared/infrastructure/health.controller.ts` e registrar no `SharedModule`
- [ ] T035 [P] [US2] Criar a interface `Saude` (`status: 'ok' | 'degraded'`, `database: 'up' | 'down'`) em `apps/web/src/app/models/saude.model.ts`
- [ ] T036 [US2] Criar `SaudeService` com `httpResource<Saude>(() => '/api/health')` em `apps/web/src/app/services/saude.service.ts`
- [ ] T037 [US2] Criar a página `inicio` (`mat-card`, `@if`/`@else` para carregando, ok e erro, `OnPush`) em `apps/web/src/app/pages/inicio/inicio.ts` e `inicio.html`
- [ ] T038 [US2] Configurar as rotas com lazy loading (`''` → `layout-publico` com filho `inicio` via `loadComponent`) em `apps/web/src/app/app.routes.ts`
- [ ] T046 [P] [US2] Criar `apps/api/vitest.config.e2e-db.ts` (inclui `**/*.db-e2e-spec.ts` e carrega `apps/api/.env.test`), `apps/api/.env.test.example` com `DATABASE_URL=postgresql://gestao:gestao@localhost:5432/gestao_veiculos_test` e o script `test:e2e:db` em `apps/api/package.json`; ignorar `*.db-e2e-spec.ts` em `apps/api/vitest.config.e2e.ts`
- [ ] T047 [US2] Testar `GET /api/health` contra o banco real em `apps/api/test/health.db-e2e-spec.ts`: 200 `{ status: 'ok', database: 'up' }` (depende de T034 e T046; princípio V)

**Checkpoint**: US1 e US2 funcionam juntas; `npm run dev` mostra a tela inicial com o estado da API.

---

## Phase 5: User Story 3 - Padrão de commits garantido (Priority: P3)

**Goal**: provar automaticamente as regras de `contracts/commit-message.md`.

**Independent Test**: `npm run test:commits` passa.

### Tests for User Story 3 ⚠️

- [ ] T039 [US3] Instalar `@commitlint/lint` e `@commitlint/load` em `devDependencies` da raiz e criar `scripts/test-commitlint.mjs`, que roda o `@commitlint/lint` com `commitlint.config.mjs` sobre cada linha da tabela de `contracts/commit-message.md` (aceitas e recusadas, incluindo `Co-Authored-By` e linha de corpo com mais de 100 caracteres) e sai com código 1 se algum resultado divergir

### Implementation for User Story 3

- [ ] T040 [US3] Adicionar o script `test:commits` em `package.json` e incluí-lo no script `test` da raiz

**Checkpoint**: as três histórias funcionam de forma independente.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T041 [P] Escrever o `README.md` da raiz: pré-requisitos, `npm install`, `infra/setup-db.sh`, `npm run mailpit`, `.env`, `npm run dev`, e-mail de teste, como liberar as portas 1025/8025 se estiverem ocupadas e os comandos de teste (FR-015)
- [ ] T042 [P] Rodar `npm run lint -w api` e `npx prettier --check .` e corrigir o que aparecer
- [ ] T043 Rodar `npm test` na raiz (API unit + e2e, web, commits) e confirmar que passa sem Docker (SC-006)
- [ ] T044 Com Docker, Postgres e Mailpit no ar, rodar `npm run test:e2e:db -w api` e validar à mão o `quickstart.md` (seções 1 a 4), registrando o resultado na seção "Validação" no fim de `specs/001-fundacao/quickstart.md`
- [ ] T045 Mudar o status para `Implemented` em `specs/001-fundacao/spec.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001–T006 concluídas; T007 e T008 independentes.
- **Foundational (Phase 2)**: depende do Setup e bloqueia todas as histórias.
- **US1 (Phase 3)**: depende da Phase 2 (T016 para o e2e).
- **US2 (Phase 4)**: depende da Phase 2 (T013, T015, T017, T018); não depende da US1.
- **US3 (Phase 5)**: depende só do T004; pode rodar em paralelo com tudo.
- **Polish (Phase 6)**: depois das histórias. O T044 exige o Docker ligado.
- **T046/T047**: dentro da US2; o T047 só roda com o Postgres no ar (fora do `npm test` padrão).

### Within Each User Story

- Testes primeiro, falhando (T019–T022, T032–T033, T047, T039).
- Porta e templates → adaptadores → decorador → fábrica → controller → módulo.
- Um commit por tarefa ou grupo lógico (`test(mail): ...`, `feat(mail): ...`, `feat(web): ...`).

### Parallel Opportunities

- T007 ∥ T008.
- T009 ∥ T010 ∥ T011 ∥ T014 ∥ T017 ∥ T018.
- US1: T019 ∥ T020 ∥ T021 ∥ T022; depois T023 ∥ T024 ∥ T025 ∥ T026 ∥ T029.
- US2: T032 ∥ T033; T035 em paralelo com T034.
- US3 inteira em paralelo com US1/US2.

---

## Parallel Example: User Story 1

```bash
# Testes da US1 juntos:
Task: "safe-mail-sender.spec.ts em apps/api/src/modules/mail/infrastructure/"
Task: "mail-sender.factory.spec.ts em apps/api/src/modules/mail/infrastructure/"
Task: "templates.spec.ts em apps/api/src/modules/mail/application/templates/"
Task: "dev-mail.e2e-spec.ts em apps/api/test/"

# Peças independentes da US1:
Task: "porta MailSender em application/ports/mail-sender.ts"
Task: "SmtpMailSender em infrastructure/smtp-mail-sender.ts"
Task: "FakeMailSender em infrastructure/fake-mail-sender.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir as Phases 1 e 2.
2. Concluir a Phase 3 (US1).
3. **Parar e validar**: `POST /api/dev/test-mail` → mensagem no Mailpit (critério de pronto da etapa).

### Incremental Delivery

1. Setup + Foundational → API e front sobem.
2. US1 → e-mail de teste no Mailpit (MVP).
3. US2 → tela inicial com o health e `npm run dev`.
4. US3 → teste automático do commitlint.
5. Polish → README e validação do quickstart; abrir PR da `001-fundacao` para a `main`.

---

## Notes

- O código escrito antes da spec (guardado fora do repositório) pode ser reaproveitado tarefa a tarefa, desde
  que siga a descrição exata da tarefa: por exemplo, o `MAIL_DRIVER` só aceita `smtp` nesta feature, e o
  `SesMailSender` fica para a 006.
- `apps/api/src/generated/` é gerado pelo `postinstall` e não vai para o Git.
- Sem `Co-Authored-By` em nenhum commit.
