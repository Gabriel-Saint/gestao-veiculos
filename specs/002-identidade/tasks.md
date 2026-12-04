---
description: 'Lista de tarefas da feature 002-identidade'
---

# Tasks: Identidade

**Input**: Design documents from `specs/002-identidade/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V). Testes de cada história vêm antes da implementação.

**Organization**: US1 = cadastro e confirmação, US2 = sessão, US3 = redefinição (critério de pronto),
US4 = alterar senha logado.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- Caminhos: `apps/api/src/...` abreviado como `api/...`, `apps/web/src/app/...` como `web/...`

---

## Phase 1: Setup

- [x] T001 Conferir em `apps/api/package.json` as dependências `@nestjs/jwt`, `argon2`, `cookie-parser` e `@types/cookie-parser` (instaladas no scaffold) e reinstalar nas versões do plan.md se faltarem
- [x] T002 [P] Adicionar `JWT_ACCESS_TTL` (inteiro > 0, padrão 900 s) e `JWT_REFRESH_DAYS` (inteiro > 0, padrão 7) em `api/shared/infrastructure/config.ts`, com casos em `config.spec.ts`, e documentar em `apps/api/.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ CRITICAL**: nenhuma história começa antes desta fase.

### Banco

- [x] T003 Adicionar ao `apps/api/prisma/schema.prisma` os modelos `User`, `Fleet`, `AuthToken`, `RefreshToken` e os enums `Role`, `UserStatus`, `AuthTokenType` conforme `data-model.md` (`users.email` único; `fleets.owner_id` único; `auth_tokens.token_hash` único; índice `(user_id, type)`; `refresh_tokens.replaced_by_id uuid` nulo; colunas `snake_case` via `@map`; `@@map` nas tabelas) e gerar `apps/api/prisma/migrations/20261204120000_identidade/migration.sql` + `migration_lock.toml` com `prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`

### Núcleo compartilhado

- [x] T004 [P] Criar o tipo `Actor { userId, role: 'OWNER' | 'DRIVER', fleetId, sessionId }` em `api/shared/application/actor.ts`, a porta `IdGenerator` + `ID_GENERATOR` em `api/shared/application/ports/id-generator.ts`, `UuidGenerator` em `api/shared/infrastructure/uuid-generator.ts` (registrado no `SharedModule`) e `SequentialIds` em `api/shared/testing/sequential-ids.ts`
- [x] T005 [P] Criar `@Public()` em `api/shared/infrastructure/http/public.decorator.ts` e `@CurrentActor()` (lê `request.actor`) em `api/shared/infrastructure/http/current-actor.decorator.ts`
- [x] T006 Marcar `HealthController` (`api/shared/infrastructure/health.controller.ts`) e `DevMailController` (`api/modules/mail/infrastructure/dev-mail.controller.ts`) com `@Public()`

### Domínio de identidade (testes primeiro)

- [x] T007 [P] Testar `Email` em `api/modules/identity/domain/email.spec.ts`: normaliza `"  Ana@Exemplo.COM "` → `ana@exemplo.com`; recusa sem `@`, vazio e > 254 caracteres com `INVALID_EMAIL`
- [x] T008 [P] Testar `PasswordPolicy` em `api/modules/identity/domain/password-policy.spec.ts`: aceita `segredo123`; recusa `curto1` (< 8), `somenteletras`, `12345678` com `WEAK_PASSWORD` e motivo
- [x] T009 [P] Testar `AuthToken` e `Session` em `api/modules/identity/domain/auth-token.spec.ts` e `session.spec.ts` com `FixedClock`: token utilizável antes de expirar e não usado; `use()` em token usado/expirado lança `INVALID_TOKEN`; sessão ativa até 7 dias; `revoke()`; `rotate()` grava `replacedById`; `canBeReplayed(now)` só se rotacionada há < 10 s e nunca se revogada por logout
- [x] T010 [P] Testar `User` em `api/modules/identity/domain/user.spec.ts`: `registerOwner` nasce `OWNER`/`PENDING` com nome sem espaços nas pontas (1 a 100 caracteres, senão `INVALID_NAME`); `activate()` é idempotente; `changePassword(hash)` troca o hash
- [x] T011 Implementar `api/modules/identity/domain/{errors.ts, email.ts, password-policy.ts, auth-token.ts, session.ts, user.ts, fleet.ts}` até T007–T010 passarem (erros: `INVALID_EMAIL`, `INVALID_NAME`, `WEAK_PASSWORD` → validation; `INVALID_TOKEN` → validation; `INVALID_CREDENTIALS`, `INVALID_SESSION` → unauthorized; `EMAIL_NOT_CONFIRMED` → forbidden; `WRONG_CURRENT_PASSWORD`, `SAME_PASSWORD` → validation)

### Portas, adaptadores e kit de teste

- [x] T012 Criar as portas em `api/modules/identity/application/ports/`: `user-repository.ts` (`findById`, `findByEmail`, `save`, `createOwnerWithFleet(user, fleet)`, `findFleetName(fleetId)`), `auth-token-repository.ts` (`save`, `findByHash`, `invalidateActive(userId, type, now)`), `session-repository.ts` (`save`, `findById`, `revokeAllForUser(userId, now, exceptId?)`), `password-hasher.ts` (`hash`, `verify`), `token-generator.ts` (`generate(): { value, hash }`, `hash(value)`), `access-token-issuer.ts` (`issue(actor): { token, expiresIn }`), e `api/modules/identity/application/identity-config.ts` (`appUrl`, `accessTtlSeconds`, `refreshDays`)
- [x] T013 [P] Criar o kit de teste em `api/modules/identity/testing/`: `in-memory-user.repository.ts`, `in-memory-auth-token.repository.ts`, `in-memory-session.repository.ts`, `fake-hasher.ts` (`hash(x) = 'hash:' + x`), `fake-access-token-issuer.ts` e `identity-test-kit.ts` (monta tudo com `FixedClock`, `SequentialIds`, `FakeMailSender`, `CryptoTokenGenerator`)
- [x] T014 [P] Implementar `Argon2Hasher` (`argon2id`), `CryptoTokenGenerator` (32 bytes `randomBytes` base64url, `sha256` hex) com teste em `crypto-token-generator.spec.ts`, e `JwtAccessTokenIssuer` (`JwtService.sign({ sub, role, fleetId, sid }, { expiresIn: JWT_ACCESS_TTL })`) em `api/modules/identity/infrastructure/security/`
- [x] T015 Implementar `PrismaUserRepository` (com `createOwnerWithFleet` numa `$transaction`: insert user sem frota → insert fleet → update `users.fleet_id`), `PrismaAuthTokenRepository` e `PrismaSessionRepository` em `api/modules/identity/infrastructure/persistence/`
- [x] T016 Testar o `JwtAuthGuard` em `api/modules/identity/infrastructure/http/jwt-auth.guard.spec.ts` (rota `@Public()` passa sem token; sem token/expirado/assinatura errada → `401 UNAUTHENTICATED`; token válido põe `Actor` em `request.actor`) e implementar em `jwt-auth.guard.ts`
- [x] T017 Criar `IdentityModule` em `api/modules/identity/infrastructure/identity.module.ts` (`JwtModule.registerAsync` com `JWT_SECRET`, `APP_GUARD` → `JwtAuthGuard`, providers das portas e casos de uso), importar no `AppModule` e adicionar `cookie-parser` em `api/shared/infrastructure/configure-app.ts`
- [x] T018 [P] Criar `confirmEmailMail`, `accountExistsMail`, `resetPasswordMail`, `passwordChangedMail` em `api/modules/mail/application/templates/auth-emails.ts` (assuntos do `contracts/auth-api.md`, HTML escapado + texto) com testes em `auth-emails.spec.ts`

**Checkpoint**: domínio testado, migration gerada, rotas não públicas já exigem login.

---

## Phase 3: User Story 1 - Criar conta e confirmar o e-mail (Priority: P1) 🎯 MVP

**Goal**: cadastro do dono + frota, confirmação por link de 24 h, reenvio.

**Independent Test**: quickstart, seção 1.

### Tests for User Story 1 ⚠️

- [x] T019 [P] [US1] Testar `RegisterOwner` em `api/modules/identity/application/use-cases/register-owner.spec.ts`: e-mail novo cria usuário `PENDING` + frota "Frota de {nome}" e envia "Confirme seu e-mail" com link `APP_URL/confirmar-email?token=`; e-mail de conta pendente reenvia confirmação e invalida o token anterior; e-mail de conta ativa envia "Você já tem uma conta" e não cria nada; senha fraca → `WEAK_PASSWORD`; e-mail com maiúsculas é o mesmo
- [x] T020 [P] [US1] Testar `ConfirmEmail` em `confirm-email.spec.ts`: token válido ativa a conta e marca uso; token usado, expirado (24 h + 1 s no `FixedClock`), inexistente ou de outro tipo → `INVALID_TOKEN`
- [x] T021 [P] [US1] Testar `ResendConfirmation` em `resend-confirmation.spec.ts`: conta pendente recebe novo link e o antigo deixa de valer; conta ativa ou inexistente não recebe nada e o caso de uso não lança

### Implementation for User Story 1

- [x] T022 [US1] Implementar `RegisterOwner`, `ConfirmEmail` e `ResendConfirmation` em `api/modules/identity/application/use-cases/` até T019–T021 passarem
- [x] T023 [US1] Criar os schemas Zod `RegisterBody` (`name` 1–100 trim, `email`, `password`), `ConfirmEmailBody`, `EmailBody` em `api/modules/identity/infrastructure/http/auth.schemas.ts` e as rotas `POST /auth/register` (202), `/auth/confirm-email` (200), `/auth/resend-confirmation` (202) em `auth.controller.ts`, todas `@Public()`
- [x] T024 [US1] Criar `apps/api/test/auth.e2e-spec.ts` (app com repositórios em memória e `FakeMailSender` via `overrideProvider`) cobrindo register 202 com a mesma mensagem para e-mail novo e existente, confirm-email 200/400 e resend 202
- [x] T025 [P] [US1] Criar `web/models/usuario.model.ts` (`Usuario`, `Sessao` do contrato) e `web/validators/senha-forte.validator.ts` (≥ 8, letra e número; erros `minlength`/`semLetra`/`semNumero`) + `senhasIguais` com teste `senha-forte.validator.spec.ts`
- [x] T026 [P] [US1] Criar `web/components/campo-senha/` (mat-form-field com botão mostrar/ocultar e dica da regra, `input()`/`model()`, `OnPush`)
- [x] T027 [US1] Criar `web/services/auth.service.ts` com `cadastrar`, `confirmarEmail`, `reenviarConfirmacao` (HttpClient, `firstValueFrom`)
- [x] T028 [US1] Criar as páginas `web/pages/cadastro/` (nome, e-mail, senha, confirmação; mensagem fixa após enviar) e `web/pages/confirmar-email/` (lê `token` da query; botão "Confirmar e-mail"; sucesso → link para `/login`; erro → formulário de reenvio) e as rotas públicas no `app.routes.ts`

**Checkpoint**: conta criada e confirmada pela interface; ainda sem login.

---

## Phase 4: User Story 2 - Entrar, permanecer conectado e sair (Priority: P1)

**Goal**: login, refresh rotativo, logout, `/auth/me`, área logada mínima.

**Independent Test**: quickstart, seção 2.

### Tests for User Story 2 ⚠️

- [x] T029 [P] [US2] Testar `Login` em `login.spec.ts`: conta ativa recebe access token + refresh `<sid>.<segredo>` e cria sessão de 7 dias; senha errada e e-mail inexistente → `INVALID_CREDENTIALS` (o hasher é chamado nos dois casos); conta pendente com senha certa → `EMAIL_NOT_CONFIRMED`
- [x] T030 [P] [US2] Testar `RefreshSession` em `refresh-session.spec.ts`: rotaciona (antiga revogada com `replacedById`, nova ativa); formato inválido, segredo errado, expirada ou revogada por logout → `INVALID_SESSION`; reuso da antiga até 10 s após a rotação gera nova sessão; após 10 s → `INVALID_SESSION`
- [x] T031 [P] [US2] Testar `Logout` e `GetCurrentUser` em `logout.spec.ts` e `get-current-user.spec.ts`: logout revoga só a sessão do cookie e ignora cookie inválido; `me` devolve `{ id, name, email, role, fleet: { id, name } }`

### Implementation for User Story 2

- [x] T032 [US2] Implementar `SessionIssuer` em `api/modules/identity/application/session-issuer.ts` e os casos de uso `Login`, `RefreshSession`, `Logout`, `GetCurrentUser` até T029–T031 passarem
- [x] T033 [US2] Criar `api/modules/identity/infrastructure/http/refresh-cookie.ts` (nome `rt`, `httpOnly`, `sameSite: 'lax'`, `path: '/api/auth'`, `secure` em produção, `maxAge` 7 dias; `set`/`clear`/`read`) e as rotas `POST /auth/login`, `/auth/refresh` (401 limpa o cookie), `/auth/logout` (204), `GET /auth/me` em `auth.controller.ts`
- [x] T034 [US2] Ampliar `apps/api/test/auth.e2e-spec.ts`: login 200 com `Set-Cookie` httpOnly; refresh troca o cookie; logout 204 e refresh seguinte 401; `/auth/me` sem token 401 e com token 200
- [x] T035 [US2] Ampliar `web/services/auth.service.ts` com `usuario = signal<Usuario | null>`, token em memória, `entrar`, `renovar` (promise compartilhada), `sair`, `restaurarSessao` e registrar `provideAppInitializer(() => inject(AuthService).restaurarSessao())` em `web/app.config.ts`
- [x] T036 [P] [US2] Testar e implementar `web/interceptors/auth.interceptor.ts` (`auth.interceptor.spec.ts`): anexa Bearer em `/api/*` exceto rotas públicas de auth; no 401 faz um único refresh para chamadas simultâneas e repete; se o refresh falhar, limpa a sessão e navega para `/login?returnUrl=`
- [x] T037 [P] [US2] Testar e implementar `web/guards/auth.guard.ts` (`auth.guard.spec.ts`): logado passa; sem sessão redireciona para `/login?returnUrl=<url>`
- [x] T038 [US2] Criar `web/pages/login/` (e-mail, senha; erro 401 com a mensagem fixa; 403 com botão reenviar confirmação; volta ao `returnUrl`) com teste `login.spec.ts`
- [x] T039 [US2] Criar `web/layouts/layout-logado/` (toolbar com nome da frota e menu do usuário: Alterar senha, Sair) e `web/pages/painel/` ("Olá, {nome}" e frota), e reorganizar `web/app.routes.ts`: `/` → `/painel` (com `authGuard`), `/status` público para a página `inicio`

**Checkpoint**: entrar, recarregar, sair e área logada protegida funcionando.

---

## Phase 5: User Story 3 - Recuperar o acesso pelo e-mail (Priority: P2)

**Goal**: esqueci/redefinir senha com link de 30 min e aviso de senha alterada. Critério de pronto.

**Independent Test**: quickstart, seção 3; `npm run test:e2e:db -w api`.

### Tests for User Story 3 ⚠️

- [x] T040 [P] [US3] Testar `RequestPasswordReset` em `request-password-reset.spec.ts`: conta existente recebe "Redefinir senha" com link `APP_URL/redefinir-senha?token=` e só o último link vale; e-mail inexistente não envia nada e não lança
- [x] T041 [P] [US3] Testar `ResetPassword` em `reset-password.spec.ts`: token válido (< 30 min) troca a senha, marca uso, revoga todas as sessões, ativa conta pendente e envia "Sua senha foi alterada"; token usado, expirado (30 min + 1 s) ou substituído → `INVALID_TOKEN`; senha fraca → `WEAK_PASSWORD`

### Implementation for User Story 3

- [x] T042 [US3] Implementar `RequestPasswordReset` e `ResetPassword` em `api/modules/identity/application/use-cases/` até T040–T041 passarem
- [x] T043 [US3] Adicionar `ResetPasswordBody` e as rotas `POST /auth/forgot-password` (202) e `/auth/reset-password` (200) em `auth.controller.ts`, e os casos no `apps/api/test/auth.e2e-spec.ts` (mesma resposta para e-mail existente e inexistente)
- [x] T044 [US3] Criar `apps/api/test/global-setup.db.ts` (aplica `prisma migrate deploy` no banco do `.env.test` e limpa as tabelas) registrado em `vitest.config.e2e-db.ts`, e `apps/api/test/reset-password.db-e2e-spec.ts`: cadastra e confirma via API, pede reset, busca a mensagem na API do Mailpit (`GET http://localhost:8025/api/v1/search?query=to:<email>` e `GET /api/v1/message/<id>`), extrai o token do link, redefine, confirma que a senha antiga falha e a nova entra, e que "Sua senha foi alterada" chegou
- [x] T045 [P] [US3] Criar `web/pages/esqueci-senha/` (e-mail; mensagem fixa) e `web/pages/redefinir-senha/` (token da query; senha + confirmação; sucesso → `/login`; `INVALID_TOKEN` → link para pedir outro) e as rotas públicas

**Checkpoint**: critério de pronto da etapa atendido.

---

## Phase 6: User Story 4 - Alterar a senha estando conectado (Priority: P3)

**Goal**: troca de senha logado mantendo a sessão atual.

**Independent Test**: quickstart, seção 4.

- [x] T046 [P] [US4] Testar `ChangePassword` em `change-password.spec.ts`: senha atual certa troca a senha, revoga as outras sessões e mantém a do `actor.sessionId`, envia "Sua senha foi alterada"; atual errada → `WRONG_CURRENT_PASSWORD`; nova igual à atual → `SAME_PASSWORD`; fraca → `WEAK_PASSWORD`
- [x] T047 [US4] Implementar `ChangePassword`, `ChangePasswordBody` e `POST /auth/change-password` (204, logado) e os casos no `apps/api/test/auth.e2e-spec.ts`
- [ ] T048 [US4] Criar `web/pages/alterar-senha/` (atual, nova, confirmação; erros do contrato; sucesso → snackbar e `/painel`) com rota protegida

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T049 [P] Atualizar `README.md`: `npm run db:migrate`, `.env` com `JWT_*`, rotas de auth e o fluxo de teste da identidade
- [ ] T050 [P] Rodar `npm run lint -w api` e `npx prettier --check .` e corrigir
- [ ] T051 Rodar `npm test` na raiz e confirmar que passa sem Docker
- [ ] T052 Com Docker, Postgres e Mailpit no ar: `npm run db:migrate`, `npm run test:e2e:db -w api` e o `quickstart.md` à mão; registrar o resultado na seção "Validação" do quickstart
- [ ] T053 Mudar o status para `Implemented` em `specs/002-identidade/spec.md`

---

## Dependencies & Execution Order

- **Setup (1)** → **Foundational (2)** → histórias.
- **US1** depende da Phase 2. **US2** depende da Phase 2; a tela de login usa o `AuthService` da US1 (T027).
- **US3** depende da US2 (sessões para revogar; login na verificação). **US4** depende da US2 (`actor.sessionId`).
- **T044** exige Postgres + Mailpit (roda no T052).
- Dentro da Phase 2: T003 antes de T015; T011 antes de T012–T016; T012 antes de T013–T015; T017 por último.

### Parallel Opportunities

- T007 ∥ T008 ∥ T009 ∥ T010; T013 ∥ T014 ∥ T018.
- US1: T019 ∥ T020 ∥ T021; T025 ∥ T026.
- US2: T029 ∥ T030 ∥ T031; T036 ∥ T037.
- US3: T040 ∥ T041; T045 em paralelo com a API.

## Implementation Strategy

1. Setup + Foundational → login exigido nas rotas não públicas.
2. US1 → contas criadas e confirmadas (MVP de cadastro).
3. US2 → sessão completa na interface.
4. US3 → critério de pronto (reset lendo o Mailpit).
5. US4 → alterar senha.
6. Polish → README, validação e PR da `002-identidade`.

## Notes

- Commits curtos, em português, sem `Co-Authored-By`; a migration vai no mesmo commit do schema (T003).
- O schema completo guardado fora do repositório serve de base para o T003, mas só as 4 tabelas desta feature
  entram agora.
