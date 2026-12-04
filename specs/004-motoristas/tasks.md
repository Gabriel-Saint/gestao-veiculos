---
description: 'Lista de tarefas da feature 004-motoristas'
---

# Tasks: Motoristas

**Input**: Design documents from `specs/004-motoristas/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V). Testes de cada história vêm antes da implementação.

**Organization**: US1 = convidar, US2 = aceitar, US3 = gerir e atribuir, US4 = motorista nos veículos,
US6 = isolamento (P1, formam o critério de pronto); US5 = validade da CNH (P2).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- Caminhos: `apps/api/src/...` abreviado como `api/...`, `apps/web/src/app/...` como `web/...`

---

## Phase 1: Setup

- [ ] T001 Adicionar `Driver` (`drivers`: `user_id` uuid unique FK `users` cascade, `fleet_id` FK `fleets` cascade, `cnh_number` text, `cnh_due` `@db.Date` obrigatório, `UNIQUE (fleet_id, cnh_number)`) e `VehicleDriver` (`vehicle_drivers`: `vehicle_id` FK cascade, `driver_id` FK cascade, `UNIQUE (vehicle_id, driver_id)`, índice em `driver_id`), todas com `id uuid`, `created_at`, `updated_at`, em `apps/api/prisma/schema.prisma`; gerar `apps/api/prisma/migrations/<ts>_motoristas/migration.sql` por `prisma migrate diff` e truncar as tabelas novas em `apps/api/test/global-setup.db.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: domínio do motorista, portas, escopo de veículos por papel e esqueleto das rotas.

- [ ] T002 [P] Extrair `dueStatus(dueDate, today)` → `{ status: 'OK'|'DUE_SOON'|'OVERDUE', days }` (janela `DUE_SOON_DAYS = 30`) para `api/modules/fleet/domain/due-status.ts` com `due-status.spec.ts` (hoje, 30, 31 dias, ontem); `documentStatus` passa a usá-lo sem mudar o comportamento (specs da 003 seguem passando)
- [ ] T003 [P] Criar `api/modules/fleet/domain/cnh-number.ts` (remove não dígitos; exige exatamente 11 dígitos, senão `INVALID_CNH` "A CNH deve ter 11 dígitos") com `cnh-number.spec.ts`, e adicionar a `FleetErrors` em `api/modules/fleet/domain/errors.ts`: `INVALID_CNH`, `INVALID_CNH_DUE` (validation), `INVALID_DRIVER_NAME` (validation, 1–100), `EMAIL_TAKEN` "Já existe uma conta com este e-mail" e `CNH_TAKEN` "Já existe um motorista com esta CNH na sua frota" (conflict), `DRIVER_NOT_FOUND` "Motorista não encontrado" (not_found), `DRIVER_ALREADY_ACTIVE` "Este motorista já aceitou o convite" (conflict), `SESSION_ENDED` "Sessão expirada. Entre de novo." (unauthorized)
- [ ] T004 Criar `api/modules/fleet/domain/driver.ts` (`Driver.invite(...)`, `restore`, `update(changes)` atômico, `cnhState(now)` via `localDate` + `dueStatus`, `assertCanResendInvite()`; regras: nome 1–100 após trim, e-mail pelas regras do `Email` da 002 normalizado em minúsculas, CNH pelo `CnhNumber`, `cnhDue` `YYYY-MM-DD` entre 2000-01-01 e 2100-12-31, `vehicleIds` sem duplicados) com `driver.spec.ts` usando `FixedClock`
- [ ] T005 Criar as portas `api/modules/fleet/application/ports/driver-repository.ts` (`list(fleetId)`, `findById(fleetId, id)`, `findByUserId(fleetId, userId)`, `create(driver)` — usuário DRIVER/PENDING + perfil + atribuições numa transação; `EMAIL_TAKEN`/`CNH_TAKEN` sob concorrência —, `update(driver)` com troca do conjunto de veículos, `delete(fleetId, id)` → boolean; token `DRIVER_REPOSITORY`) e `driver-invitations.ts` (`send({ userId }): Promise<void>`; token `DRIVER_INVITATIONS`); estender `fleet-deps.ts` com `drivers` e `invitations`; criar `driver-view.ts` (`toDriverView(driver, vehicles, now)` no formato `DriverView` de `contracts/drivers-api.md`) com `driver-view.spec.ts`
- [ ] T006 Adicionar escopo por papel aos veículos: `api/modules/fleet/application/vehicle-access.ts` (`VehicleScope = { fleetId, assignedTo?: string }`; `scopeOf(actor)`; `assertDriverActive(deps, actor)` que lança `SESSION_ENDED` se o ator `DRIVER` não tem perfil); `VehicleRepository.list/findById/recordReading/listReadings` passam a receber `VehicleScope`; novos `countInFleet(fleetId, ids)` e `driversOf(fleetId, vehicleId)` → `{ id, name }[]`; ajustar os casos de uso da 003 e seus specs para a nova assinatura (dono continua igual)
- [ ] T007 Criar `api/modules/fleet/testing/in-memory-driver.repository.ts` (compartilha o conjunto de e-mails e o mapa `userNames` com o repositório de veículos; simula `EMAIL_TAKEN`/`CNH_TAKEN`; remover apaga atribuições) e `fake-driver-invitations.ts` (registra os `userId` enviados; pode ser configurado para falhar); atualizar `in-memory-vehicle.repository.ts` para filtrar por `assignedTo` e `fleet-test-kit.ts` com o ator `motoristaA` (DRIVER da `fleet-a`)
- [ ] T008 Criar `api/modules/fleet/infrastructure/persistence/prisma-driver.repository.ts` (create em `$transaction`: `user` + `driver` + `vehicleDriver.createMany`; `P2002` em `email` → `EMAIL_TAKEN`, em `fleet_id,cnh_number` → `CNH_TAKEN`; `update` troca o conjunto com `deleteMany` + `createMany` na mesma transação; `delete` apaga o `user` da frota com papel DRIVER) e ajustar `prisma-vehicle.repository.ts` ao `VehicleScope` (`assignments: { some: { driver: { userId } } }`), `countInFleet` e `driversOf`
- [ ] T009 Criar `api/modules/fleet/infrastructure/http/drivers.controller.ts` vazio (`@Controller('drivers') @Roles('OWNER')`) e `drivers.schemas.ts` (Zod `strict`: `InviteDriverBody { name, email, cnhNumber, cnhDue: 'YYYY-MM-DD', vehicleIds?: uuid[] (máx. 500) }`, `UpdateDriverBody` sem `email`); ligar `DRIVER_REPOSITORY` e `FLEET_DEPS` em `fleet.module.ts`; em `apps/api/test/create-test-app.ts` sobrepor `DRIVER_REPOSITORY` e `DRIVER_INVITATIONS` pelos dublês e expor `drivers` e `invitations`
- [ ] T010 [P] Criar `web/models/motorista.model.ts` (tipos de `contracts/drivers-api.md`), `web/services/motoristas.service.ts` (`lista()`, `detalhe(id)` com `httpResource`; `convidar`, `atualizar`, `remover`, `reenviarConvite`) e `web/components/estado-vencimento/` (generaliza o texto e as cores de `estado-documento` para qualquer vencimento; `estado-documento` passa a usá-lo) com `estado-vencimento.spec.ts`
- [ ] T011 [P] Criar `web/guards/papel.guard.ts` (`papelGuard('OWNER'|'DRIVER')`: papel errado redireciona para a rota inicial do papel) e `rotaInicial(papel)` no `AuthService` (dono → `/painel`, motorista → `/meus-veiculos`) com `papel.guard.spec.ts`; aplicar `papelGuard('OWNER')` às rotas `painel` e `veiculos/**` e usar `rotaInicial` no redirecionamento de `''` e após o login em `web/app.routes.ts` e `web/pages/login/`

**Checkpoint**: `npm test` passa; veículos seguem iguais para o dono; `/api/drivers` exige papel de dono.

---

## Phase 3: User Story 1 - Convidar um motorista (Priority: P1) 🎯 MVP

**Goal**: o dono convida e o motorista recebe o e-mail com o link de 72 h.

**Independent Test**: convidar Carlos e ver "Pendente" na lista e o e-mail na caixa de teste.

- [ ] T012 [P] [US1] Testar `InviteDriver` em `api/modules/fleet/application/use-cases/invite-driver.spec.ts`: cria PENDING com CNH normalizada e veículos; chama `invitations.send` depois de gravar; falha do envio não falha o caso de uso (vira log); e-mail repetido → `EMAIL_TAKEN`; CNH repetida na frota → `CNH_TAKEN`; mesma CNH em outra frota aceita; veículo de outra frota ou inexistente → `VEHICLE_NOT_FOUND` e nada é gravado
- [ ] T013 [P] [US1] Testar `ResendInvite` em `resend-invite.spec.ts`: pendente → `send`; ativo → `DRIVER_ALREADY_ACTIVE`; outra frota → `DRIVER_NOT_FOUND`
- [ ] T014 [US1] Implementar `InviteDriver` e `ResendInvite` até T012–T013 passarem
- [ ] T015 [P] [US1] Criar `driverInviteMail({ to, name, fleetName, link })` ("Convite de motorista", HTML + texto, link válido por 72 horas) em `api/modules/mail/application/templates/auth-emails.ts` com caso em `auth-emails.spec.ts`
- [ ] T016 [US1] (depende de T015) Criar `api/modules/identity/application/use-cases/send-driver-invite.ts` (busca o usuário, `issueEmailToken(..., 'INVITE')` invalida os anteriores, envia `driverInviteMail` com `link(appUrl, '/aceitar-convite', token)`) com `send-driver-invite.spec.ts`, o adaptador `api/modules/identity/infrastructure/identity-driver-invitations.ts` (implementa `DriverInvitations`) exportado pelo `IdentityModule` como `DRIVER_INVITATIONS`, e `FleetModule` importando-o
- [ ] T017 [US1] Adicionar `POST /drivers` (201 `DriverView`) e `POST /drivers/:id/invite` (202) em `drivers.controller.ts`, com casos em `apps/api/test/drivers.e2e-spec.ts` (401, 403 para motorista, 201, 409 e-mail, 409 CNH, 400 CNH com 10 dígitos, 202 reenvio, 409 já ativo)
- [ ] T018 [US1] Criar `web/pages/motorista-form/` no modo novo (nome, e-mail, CNH, validade `type="date"`, caixas com os veículos da frota de `VeiculosService.lista()`; 409 → erro no campo certo; sucesso → `/motoristas` com snackbar "Convite enviado para {e-mail}") com `motorista-form.spec.ts`; rotas `/motoristas/novo` (dono) e link "Motoristas" no menu do dono

**Checkpoint**: convite pela interface gera o e-mail.

---

## Phase 4: User Story 2 - Aceitar o convite e entrar (Priority: P1) 🎯 Critério de pronto

**Goal**: o motorista define a senha pelo link e entra.

**Independent Test**: abrir o link, definir a senha e cair em "Meus veículos" conectado.

- [ ] T019 [P] [US2] Testar `GetInvite` e `AcceptInvite` em `api/modules/identity/application/use-cases/get-invite.spec.ts` e `accept-invite.spec.ts`: info devolve nome e frota sem consumir; aceite com senha válida grava hash, ativa, consome o token e abre a sessão; senha fraca → `WEAK_PASSWORD` sem consumir; token expirado (72 h + 1 s), usado, substituído, de outro tipo ou de usuário removido → `INVALID_TOKEN` com "Link inválido ou expirado. Peça um novo ao dono da frota."; segundo aceite do mesmo link falha
- [ ] T020 [US2] Implementar `GetInvite` (busca o token pelo hash, confere tipo `INVITE`, validade e uso sem gravar) e `AcceptInvite` (`PasswordPolicy`, `consumeEmailToken`, `changePassword`, `activate`, `startSession`) e adicionar `IdentityErrors.invalidInvite()` até T019 passar
- [ ] T021 [US2] Adicionar `POST /auth/invite-info` e `POST /auth/accept-invite` (`@Public()`, resposta e cookie `rt` iguais ao login) em `auth.controller.ts`/`auth.schemas.ts`, com casos em `drivers.e2e-spec.ts` (pendente não entra com `INVALID_CREDENTIALS`; aceite → 200 + cookie; login depois funciona; link reutilizado → 400)
- [ ] T022 [US2] Criar `web/pages/aceitar-convite/` (lê `token` da query, chama `invite-info`; mostra "Olá, {nome}" e a frota; senha + confirmação com as regras da 002; sucesso → sessão no `AuthService` e `rotaInicial`; erro → mensagem e link para `/login`) com `aceitar-convite.spec.ts`; `AuthService.aceitarConvite(token, senha)` e `infoConvite(token)`; rota pública `/aceitar-convite`

**Checkpoint**: convite → aceite → logado como motorista.

---

## Phase 5: User Story 3 - Gerir motoristas e atribuir veículos (Priority: P1)

**Goal**: listar, editar, atribuir e remover motoristas.

**Independent Test**: atribuir a Strada a Carlos e vê-lo no detalhe da Strada; remover e a atribuição some.

- [ ] T023 [P] [US3] Testar `ListDrivers`, `GetDriver`, `UpdateDriver` e `RemoveDriver` em `api/modules/fleet/application/use-cases/*.spec.ts`: lista da frota ordenada por nome com placas e estado da CNH; update troca nome/CNH/conjunto de veículos de uma vez (inválido não muda nada; veículo de outra frota → `VEHICLE_NOT_FOUND`; CNH de outro motorista da frota → `CNH_TAKEN`); remove apaga e devolve `DRIVER_NOT_FOUND` na segunda vez
- [ ] T024 [US3] Implementar `ListDrivers`, `GetDriver`, `UpdateDriver` e `RemoveDriver` até T023 passar
- [ ] T025 [US3] Adicionar `GET /drivers`, `GET /drivers/:id`, `PATCH /drivers/:id` e `DELETE /drivers/:id` (com `UuidParamPipe(FleetErrors.driverNotFound)`) em `drivers.controller.ts`, e `drivers` (`{ id, name }[]`) no `GET /vehicles/:id` só para o dono, com casos em `drivers.e2e-spec.ts` e `vehicles.e2e-spec.ts` (400 se o `PATCH` trouxer `email`)
- [ ] T026 [US3] Criar `web/pages/motoristas/` (tabela com nome, e-mail, situação "Pendente"/"Ativo", CNH com `estado-vencimento`, placas; busca por nome ou e-mail sem acento; estado vazio com "Convidar motorista"; `mat-progress-bar`) com `motoristas.spec.ts`; rota `/motoristas` (dono)
- [ ] T027 [US3] Completar `web/pages/motorista-form/` no modo edição (`/motoristas/:id/editar`; e-mail só leitura; caixas pré-marcadas; "Reenviar convite" só se pendente; "Remover" com `confirmar-exclusao` e volta para `/motoristas`; 404 → "Motorista não encontrado") com casos em `motorista-form.spec.ts`
- [ ] T028 [US3] Mostrar "Motoristas" (nomes atribuídos ou "Nenhum motorista atribuído") no `web/pages/veiculo-detalhe/` do dono, com caso em `veiculo-detalhe.spec.ts`

**Checkpoint**: atribuição visível dos dois lados.

---

## Phase 6: User Story 4 - Motorista nos seus veículos (Priority: P1) 🎯 Critério de pronto

**Goal**: o motorista vê só os veículos atribuídos e registra leituras.

**Independent Test**: Carlos vê só a Strada, registra 46.000 km e o dono vê "Carlos" no histórico.

- [ ] T029 [P] [US4] Testar nos specs de `ListVehicles`, `GetVehicle`, `RecordOdometerReading` e `ListOdometerReadings`: motorista vê só atribuídos; não atribuído → `VEHICLE_NOT_FOUND`; leitura com autor = motorista; motorista sem perfil (removido) → `SESSION_ENDED`; detalhe do motorista sem `drivers`
- [ ] T030 [US4] Aplicar `scopeOf(actor)` e `assertDriverActive` nesses casos de uso até T029 passar; em `vehicles.controller.ts`, tirar `@Roles('OWNER')` da classe e pôr em `POST /`, `PATCH :id` e `DELETE :id`; casos em `vehicles.e2e-spec.ts` (motorista: 200 lista filtrada, 404 não atribuído, 201 leitura, 403 criar/editar/excluir, 401 `SESSION_ENDED` após remoção)
- [ ] T031 [US4] Criar `web/pages/meus-veiculos/` (cartões com placa, modelo e km atual; vazio → "Nenhum veículo atribuído a você. Fale com o dono da frota.") com `meus-veiculos.spec.ts`; rotas `/meus-veiculos` e `/meus-veiculos/:id` com `papelGuard('DRIVER')`, o detalhe reusando `VeiculoDetalhe`
- [ ] T032 [US4] Em `web/pages/veiculo-detalhe/`, esconder editar, excluir, vencimentos e motoristas para o motorista e voltar para `/meus-veiculos`; em `web/layouts/layout-logado/`, menu por papel (dono: Painel, Veículos, Motoristas; motorista: Meus veículos); casos em `veiculo-detalhe.spec.ts` e `layout-logado.spec.ts`

**Checkpoint**: critério de pronto pela interface.

---

## Phase 7: User Story 5 - Validade da CNH (Priority: P2)

**Goal**: destacar CNH vencida ou vencendo em 30 dias.

**Independent Test**: CNH vencida ontem → "venceu há 1 dia"; em 10 dias → "vence em 10 dias".

- [ ] T033 [P] [US5] Garantir em `driver-view.spec.ts` os estados `OVERDUE`/`DUE_SOON`/`OK` com "hoje" em Brasília e em `motoristas.spec.ts` os textos "CNH venceu há 1 dia", "vence hoje", "vence em 10 dias" e a data sem destaque acima de 30 dias
- [ ] T034 [US5] Adicionar ao `web/pages/painel/` o cartão "Motoristas" (total e CNH vencida/vencendo) a partir de `MotoristasService.lista()`, com caso em `painel.spec.ts`

---

## Phase 8: User Story 6 - Isolamento entre frotas (Priority: P1)

**Goal**: nada de motoristas, convites ou atribuições cruza frotas.

**Independent Test**: dono B não vê, edita, reenvia nem remove Carlos da frota A; nem atribui veículos cruzados.

- [ ] T035 [US6] Casos em `apps/api/test/drivers.e2e-spec.ts`: dono B → 404 em `GET/PATCH/DELETE /drivers/:idDeA` e `POST /drivers/:idDeA/invite`; B atribuindo veículo de A ao seu motorista → 404 `VEHICLE_NOT_FOUND`; motorista de A abrindo veículo de B → 404; lista de B não tem Carlos
- [ ] T036 [US6] Criar `apps/api/test/drivers.db-e2e-spec.ts` (banco `_test` + Mailpit): dono convida com um veículo atribuído; lê o link na API do Mailpit; aceita; motorista lista só o veículo atribuído e registra leitura; dono vê o autor com o nome do motorista; dois convites simultâneos com o mesmo e-mail → um 201 e um 409; remoção mantém a leitura com autor nulo e o `refresh` do motorista removido responde 401 (FR-011); excluir um veículo apaga a atribuição e mantém o motorista (FR-013)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T037 [P] Atualizar `README.md`: rotas `/api/drivers`, `invite-info`, `accept-invite`, mudanças de acesso em `/api/vehicles` e o roteiro "Testar os motoristas à mão" de `quickstart.md`
- [ ] T038 [P] Rodar `npm run lint -w api` e `npx prettier --check .` sem erros
- [ ] T039 Rodar `npm test` na raiz e `ng build` do front, tudo verde
- [ ] T040 Com Docker, Postgres e Mailpit no ar: `npm run db:migrate -w api`, `npm run test:e2e:db -w api` e o roteiro manual de `quickstart.md`, anotando o resultado em "Validação" (SC-001 e SC-002 cronometrados)
- [ ] T041 Mudar o status para `Implemented` em `specs/004-motoristas/spec.md` depois da T040

---

## Dependencies & Execution Order

- Setup (T001) → Foundational (T002–T011) → histórias.
- T002, T003 em paralelo; T004 depende de T002–T003; T005 de T004; T006 de T005; T007–T009 de T006.
- US1 (T012–T018) antes de US2 (T019–T022): o aceite precisa do convite.
- US3 (T023–T028) depende de US1; US4 (T029–T032) depende de T006–T008 e de US2 para o teste ponta a ponta.
- US5 depende de US3 (lista); US6 depende de US1–US4.
- Polish no fim.

## Parallel Example

```text
T002 due-status  |  T003 cnh-number + erros  |  T010 web model/serviço  |  T011 papelGuard
T012 spec invite |  T013 spec resend         |  T015 template do e-mail
```

## Implementation Strategy

1. Fundação + US1 + US2: convite e aceite ponta a ponta.
2. US3 + US4: atribuição e acesso do motorista → critério de pronto.
3. US5 + US6 + polish; validação manual (T040) fica com o usuário.
