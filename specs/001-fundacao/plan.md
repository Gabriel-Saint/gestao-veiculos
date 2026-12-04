# Implementation Plan: Fundação do projeto

**Branch**: `001-fundacao` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-fundacao/spec.md`

## Summary

Montar o monorepo (npm workspaces) com `apps/api` (NestJS 12, ESM, hexagonal) e `apps/web` (Angular 22
zoneless + Angular Material), o preparo do banco no Postgres já existente, o Mailpit em container e a
garantia do padrão de commits. A API ganha a porta `MailSender` com os adaptadores SMTP (Mailpit) e em
memória, um decorador que transforma falha de envio em log, a validação de configuração na subida, a rota
`GET /api/health` e a rota `POST /api/dev/test-mail`, só em desenvolvimento. O front sobe com tema M3
próprio e fala com a API pelo proxy do dev server (mesma origem).

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: API: NestJS 12 (`@nestjs/core`, `@nestjs/config`), Prisma 7.10 +
`@prisma/adapter-pg`, Nodemailer, Zod 4. Web: Angular 22.3, Angular Material/CDK 22.3. Raiz: husky 9,
commitlint 21, lint-staged 16, prettier 3, concurrently 9.

**Storage**: PostgreSQL no container existente; bancos `gestao_veiculos` e `gestao_veiculos_test`, usuário
`gestao`. Nenhuma tabela nesta feature (só conexão).

**Testing**: Vitest (API, unitários `*.spec.ts` e e2e `*.e2e-spec.ts` com Supertest e dublês; e2e de
integração `*.db-e2e-spec.ts` contra `gestao_veiculos_test` com `npm run test:e2e:db`); Vitest via
`@angular/build:unit-test` no front.

**Target Platform**: máquina local Windows 11 com Docker Desktop; navegador moderno.

**Project Type**: web application (API + SPA) em monorepo.

**Performance Goals**: e-mail de teste visível no Mailpit em ≤ 5 s (SC-001).

**Constraints**: nada sai da máquina com `MAIL_DRIVER=smtp`; testes unitários e de rotas sem banco e sem
Mailpit; integração só no banco `_test` (SC-006); nenhum serviço externo de telemetria.

**Scale/Scope**: um desenvolvedor; 2 apps; 2 rotas HTTP nesta feature.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                                                                                                                      | Status |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Backend hexagonal     | `modules/mail/{application,infrastructure}`; porta `MailSender` em `application/ports`; `shared/domain` sem imports de framework; Nest só faz o wiring no `MailModule`                   | ✅     |
| II. Frontend moderno     | Angular 22 zoneless (padrão do v22), standalone, `OnPush`, `inject()`, pastas por tipo, tema via `mat.theme`                                                                             | ✅     |
| III. Dados por frota     | Sem dados de negócio nesta feature                                                                                                                                                       | N/A    |
| IV. E-mail só pela porta | Rota de teste usa `MAIL_SENDER`; `SafeMailSender` garante que falha vira log; Mailpit no dev                                                                                             | ✅     |
| V. Testes obrigatórios   | Testes do `SafeMailSender`, da fábrica de adaptadores, da validação de config e dos templates; e2e das rotas com `FakeMailSender`; `health.db-e2e-spec.ts` contra `gestao_veiculos_test` | ✅     |
| VI. Segurança            | `.env` fora do Git, só `.env.example` versionado; `JWT_SECRET` validado (≥ 16 caracteres)                                                                                                | ✅     |
| VII. Simplicidade/local  | Sem Nx/Turbo; telemetria do template Nest (`@nestjs/observe`) removida; health check sem `@nestjs/terminus`                                                                              | ✅     |
| Fluxo (commits)          | commitlint com escopos do projeto, 72 caracteres e regra local `sem-coautoria`                                                                                                           | ✅     |

**Pós-design (Phase 1)**: reavaliado após `data-model.md` e `contracts/`; nenhuma violação nova.

## Project Structure

### Documentation (this feature)

```text
specs/001-fundacao/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── http-api.md
│   ├── mail-sender.md
│   └── commit-message.md
├── checklists/requirements.md
└── tasks.md             # gerado por /speckit-tasks
```

### Source Code (repository root)

```text
package.json              # workspaces, scripts dev/test/build, husky/lint-staged
commitlint.config.mjs     # Conventional Commits pt-BR + sem-coautoria
.husky/{pre-commit,commit-msg}
infra/
├── docker-compose.yml    # Mailpit (1025/8025), restart unless-stopped
└── setup-db.sh           # usuário + 2 bancos no container existente, idempotente

apps/api/
├── prisma.config.ts
├── prisma/schema.prisma  # só generator + datasource nesta feature
├── .env.example
├── .env.test.example     # DATABASE_URL do gestao_veiculos_test
├── vitest.config.e2e-db.ts
├── src/
│   ├── main.ts           # prefixo /api, filtro de erros, StandardSchemaValidationPipe
│   ├── app.module.ts
│   ├── generated/prisma/ # gerado, fora do Git
│   ├── shared/
│   │   ├── domain/domain-error.ts
│   │   ├── application/ports/clock.ts
│   │   ├── testing/fixed-clock.ts
│   │   └── infrastructure/
│   │       ├── config.ts            # schema Zod do .env
│   │       ├── prisma.service.ts
│   │       ├── system-clock.ts
│   │       ├── domain-error.filter.ts
│   │       ├── dev-only.guard.ts
│   │       ├── health.controller.ts
│   │       └── shared.module.ts
│   └── modules/mail/
│       ├── application/
│       │   ├── ports/mail-sender.ts
│       │   └── templates/{layout,test-mail}.ts
│       └── infrastructure/
│           ├── smtp-mail-sender.ts
│           ├── fake-mail-sender.ts
│           ├── safe-mail-sender.ts
│           ├── mail-sender.factory.ts
│           ├── dev-mail.controller.ts
│           └── mail.module.ts
└── test/
    ├── dev-mail.e2e-spec.ts
    ├── health.e2e-spec.ts
    └── health.db-e2e-spec.ts   # contra o banco de testes real

apps/web/
├── proxy.conf.json       # /api → http://localhost:3000
└── src/
    ├── styles.scss       # mat.theme (M3)
    ├── main.ts
    └── app/
        ├── app.ts, app.config.ts, app.routes.ts
        ├── layouts/layout-publico/
        ├── pages/inicio/          # mostra o estado da API (health)
        ├── services/saude.service.ts
        └── models/saude.model.ts
```

**Structure Decision**: monorepo com npm workspaces e dois apps em `apps/`, conforme a constituição. A API
já nasce com a estrutura `shared/` + `modules/<contexto>/{domain,application,infrastructure}`; nesta feature
só existe o contexto `mail`. O front já usa as pastas por tipo, criando apenas as necessárias agora.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
