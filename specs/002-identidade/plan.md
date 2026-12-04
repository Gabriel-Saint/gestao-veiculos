# Implementation Plan: Identidade

**Branch**: `002-identidade` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-identidade/spec.md`

## Summary

Criar o contexto `identity` da API (domínio, casos de uso, portas e adaptadores) com cadastro do dono + frota,
confirmação de e-mail, login com JWT de 15 min + refresh rotativo de 7 dias em cookie httpOnly, logout,
esqueci/redefinir senha, alteração de senha logado e `GET /auth/me`. Um guard global exige JWT em toda rota
que não for marcada como pública; a frota e o papel vêm do token. No front, entram as telas públicas de auth,
o layout logado com painel mínimo, o `AuthService` com signals, o interceptor com renovação no 401 e o
`authGuard`. As tabelas `users`, `fleets`, `auth_tokens` e `refresh_tokens` entram numa migration desta feature.

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: herdadas da 001 + `@nestjs/jwt` 12, `argon2` 0.45, `cookie-parser` 1.4 na API;
Angular Material 22 (form-field, input, button, card, snack-bar, menu, toolbar, icon) no front.

**Storage**: PostgreSQL (`gestao_veiculos`); 4 tabelas novas via Prisma Migrate.

**Testing**: Vitest. Domínio e casos de uso com repositórios em memória, `FakeMailSender`, `FixedClock`,
`FakeHasher`. E2E HTTP com repositórios em memória (sem Docker). Integração `*.db-e2e-spec.ts` contra
`gestao_veiculos_test` + Mailpit para o fluxo de reset lendo o link (critério de pronto). Front com
`HttpTestingController`.

**Target Platform**: máquina local; navegador moderno.

**Project Type**: web application (API + SPA) em monorepo.

**Performance Goals**: e-mail no Mailpit em ≤ 5 s (SC-002); hash argon2id com parâmetros padrão (~50 ms).

**Constraints**: tokens só como hash; respostas indistinguíveis para e-mail existente/inexistente (SC-004);
refresh inacessível a JavaScript; nada de rate limiting nesta etapa.

**Scale/Scope**: 11 rotas `/auth/*`, 7 telas, 4 tabelas.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                                                                                                                                                                                        | Status |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Hexagonal             | `modules/identity/{domain,application,infrastructure}`; domínio sem Nest/Prisma/argon2; portas `UserRepository`, `AuthTokenRepository`, `SessionRepository`, `PasswordHasher`, `TokenGenerator`, `AccessTokenIssuer`, `IdGenerator`, `Clock`, `MailSender` | ✅     |
| II. Front moderno        | Páginas standalone `OnPush`, signals no `AuthService`, guard e interceptor funcionais, formulários reativos tipados, só Angular Material, pastas por tipo                                                                                                  | ✅     |
| III. Dados por frota     | JWT carrega `fleetId`; decorator `@CurrentActor()` é a única fonte de frota/papel nos controllers                                                                                                                                                          | ✅     |
| IV. E-mail só pela porta | 4 templates novos em `mail/application/templates`; casos de uso chamam `MAIL_SENDER` (já envolto no `SafeMailSender`)                                                                                                                                      | ✅     |
| V. Testes                | Testes de domínio e de cada caso de uso; e2e HTTP; integração no banco `_test` lendo o Mailpit                                                                                                                                                             | ✅     |
| VI. Segurança            | argon2id; tokens 32 bytes + SHA-256; respostas uniformes; refresh rotativo httpOnly; troca de senha revoga sessões e avisa                                                                                                                                 | ✅     |
| VII. Simplicidade        | Sem Passport (guard próprio de ~30 linhas sobre `@nestjs/jwt`); sem rate limiting; sem tabela de perfis extra                                                                                                                                              | ✅     |

**Pós-design (Phase 1)**: reavaliado após `data-model.md` e `contracts/`; a coluna extra `replaced_by_id` em
`refresh_tokens` (para tolerar duas abas renovando ao mesmo tempo) não fere nenhum princípio.

## Project Structure

### Documentation (this feature)

```text
specs/002-identidade/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-api.md
│   └── web-routes.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── prisma/
│   ├── schema.prisma                      # + User, Fleet, AuthToken, RefreshToken
│   └── migrations/<ts>_identidade/migration.sql
├── .env.example                           # + JWT_ACCESS_TTL, JWT_REFRESH_DAYS
├── src/
│   ├── shared/
│   │   ├── application/{actor.ts, ports/id-generator.ts}
│   │   ├── infrastructure/
│   │   │   ├── http/{public.decorator.ts, current-actor.decorator.ts}
│   │   │   └── uuid-generator.ts
│   │   └── testing/sequential-ids.ts
│   ├── modules/mail/application/templates/auth-emails.ts
│   └── modules/identity/
│       ├── domain/{email.ts, password-policy.ts, user.ts, fleet.ts, auth-token.ts, session.ts, errors.ts}
│       ├── application/
│       │   ├── ports/{user-repository.ts, auth-token-repository.ts, session-repository.ts,
│       │   │          password-hasher.ts, token-generator.ts, access-token-issuer.ts}
│       │   ├── identity-config.ts
│       │   ├── session-issuer.ts          # cria sessão + access token (usado por login/refresh/reset)
│       │   └── use-cases/{register-owner, confirm-email, resend-confirmation, login,
│       │                  refresh-session, logout, request-password-reset, reset-password,
│       │                  change-password, get-current-user}.ts
│       ├── infrastructure/
│       │   ├── http/{auth.controller.ts, auth.schemas.ts, jwt-auth.guard.ts, refresh-cookie.ts}
│       │   ├── persistence/{prisma-user.repository.ts, prisma-auth-token.repository.ts,
│       │   │                prisma-session.repository.ts}
│       │   ├── security/{argon2-hasher.ts, crypto-token-generator.ts, jwt-access-token-issuer.ts}
│       │   └── identity.module.ts
│       └── testing/{in-memory-*.ts, fake-hasher.ts, identity-test-kit.ts}
└── test/
    ├── auth.e2e-spec.ts                   # HTTP com repositórios em memória
    └── reset-password.db-e2e-spec.ts      # banco _test + Mailpit (critério de pronto)

apps/web/src/app/
├── models/usuario.model.ts
├── services/auth.service.ts
├── guards/auth.guard.ts
├── interceptors/auth.interceptor.ts
├── validators/senha-forte.validator.ts
├── layouts/layout-logado/
├── components/campo-senha/               # input com mostrar/ocultar + dica da regra
└── pages/{login, cadastro, confirmar-email, esqueci-senha, redefinir-senha, alterar-senha, painel}/
```

**Structure Decision**: o contexto `identity` segue o molde da constituição. Os decorators `@Public()` e
`@CurrentActor()` e o tipo `Actor` ficam em `shared/`, porque `health`, `dev-mail` e os módulos futuros os usam
sem depender de `identity`. A `Fleet` desta etapa é um agregado mínimo (id, nome, dono) dentro de `identity`,
porque só nasce no cadastro; o contexto `fleet` (003) lê a mesma tabela pelo próprio repositório.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
