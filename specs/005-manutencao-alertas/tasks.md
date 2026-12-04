---
description: 'Lista de tarefas da feature 005-manutencao-alertas'
---

# Tasks: Manutenção e alertas

**Input**: Design documents from `specs/005-manutencao-alertas/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V). Testes de cada história vêm antes da implementação.

**Organization**: US1 = planos, US2 = registrar execução, US3 = e-mail diário (P1, critério de pronto);
US4 = alertas no painel (P2).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- Caminhos: `apps/api/src/...` abreviado como `api/...`, `apps/web/src/app/...` como `web/...`

---

## Phase 1: Setup

- [x] T001 Adicionar `MaintenancePlan` (`maintenance_plans`: `vehicle_id` FK cascade, `type` enum `MaintenanceType { OIL_CHANGE TIRES REVIEW }`, `interval_km` int, `last_done_km` int, `last_done_at` `@db.Date`, `UNIQUE (vehicle_id, type)`) e `AlertLog` (`alert_logs`: `fleet_id` FK cascade, `kind` enum `AlertKind { DOCUMENT CNH MAINTENANCE }`, `target_id` text, `milestone` text, `sent_at` timestamptz, `UNIQUE (kind, target_id, milestone)`, índice `fleet_id`), com `id uuid`, `created_at`, `updated_at`, em `apps/api/prisma/schema.prisma`; gerar `apps/api/prisma/migrations/<ts>_manutencao_alertas/migration.sql` e truncar as tabelas novas em `apps/api/test/global-setup.db.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 [P] Criar `api/modules/fleet/domain/maintenance-plan.ts` (`MaintenancePlan.create(input, vehicle, now)`, `restore`, `changeInterval`, `registerDone(km, date, vehicle, now)`, `nextKm`, `state(currentKm)` → `{ nextKm, remainingKm, status }` com janela de 500 km; regras de `data-model.md`; `MAINTENANCE_NAMES` "Troca de óleo", "Pneus", "Revisão") e os erros `INVALID_INTERVAL`, `INVALID_DONE_KM`, `INVALID_DONE_DATE`, `PLAN_TYPE_TAKEN`, `PLAN_NOT_FOUND` em `api/modules/fleet/domain/errors.ts`, com `maintenance-plan.spec.ts` (óleo a cada 10.000, último 40.000: 45.000 → OK/5.000; 49.500 → DUE_SOON/500; 49.600 → DUE_SOON/400; 50.000 → DUE_SOON/0; 50.100 → OVERDUE/-100)
- [x] T003 [P] Criar `api/modules/fleet/application/ports/maintenance-plan-repository.ts` (`listByVehicle(fleetId, vehicleId)`, `listByFleet(fleetId)`, `findById(fleetId, id)`, `create` → `PLAN_TYPE_TAKEN` sob concorrência, `update`, `delete(fleetId, id)`; token `MAINTENANCE_PLAN_REPOSITORY`), estender `FleetDeps` com `plans`, criar `maintenance-view.ts` (`toPlanView(plan, currentKm)`) e `api/modules/fleet/testing/in-memory-maintenance-plan.repository.ts` (filtra pela frota via repositório de veículos; ligar no `fleet-test-kit.ts`)
- [x] T004 [P] Fazer `MailSender.send` devolver `Promise<boolean | void>` em `api/modules/mail/application/ports/mail-sender.ts`; `SafeMailSender` devolve `true` no envio e `false` quando esgota as tentativas (caso novo em `safe-mail-sender.spec.ts`)
- [x] T005 [P] Adicionar `listActiveOwners()` → `{ userId, name, email, fleetId, fleetName }[]` (donos `ACTIVE` com frota) a `UserRepository` em `api/modules/identity/application/ports/user-repository.ts`, `prisma-user.repository.ts` e `in-memory-user.repository.ts`; exportar `USER_REPOSITORY` no `IdentityModule`
- [x] T006 Criar `api/modules/fleet/infrastructure/persistence/prisma-maintenance-plan.repository.ts` (where `{ id, vehicle: { fleetId } }`; `P2002` → `PLAN_TYPE_TAKEN`; DATE ↔ `YYYY-MM-DD`), `http/maintenance.controller.ts` vazio (`@Roles('OWNER')`) e `http/maintenance.schemas.ts`; ligar em `fleet.module.ts`, exportar `VEHICLE_REPOSITORY`, `DRIVER_REPOSITORY` e `MAINTENANCE_PLAN_REPOSITORY`; sobrepor o repositório de planos pelo em memória em `apps/api/test/create-test-app.ts` (expor `plans`)

**Checkpoint**: `npm test` passa; nada muda para as features anteriores.

---

## Phase 3: User Story 1 - Planos de manutenção (Priority: P1) 🎯 MVP

**Goal**: criar, listar, editar e excluir planos com próxima e situação.

**Independent Test**: Strada em 49.600, óleo a cada 10.000, último 40.000 → "faltam 400 km".

- [x] T007 [P] [US1] Testar `CreateMaintenancePlan`, `ListMaintenancePlans`, `UpdateMaintenancePlan` e `DeleteMaintenancePlan` em `api/modules/fleet/application/use-cases/maintenance-plans.spec.ts`: cria com situação; tipo repetido no veículo → `PLAN_TYPE_TAKEN` (mesmo tipo em outro veículo aceito); `lastDoneKm` acima do km atual → `INVALID_DONE_KM`; data futura → `INVALID_DONE_DATE`; sem data vale hoje em Brasília; intervalo 499 → `INVALID_INTERVAL`; lista por `remainingKm`; veículo ou plano de outra frota → 404; excluir o veículo apaga os planos
- [x] T008 [US1] Implementar os quatro casos de uso em `api/modules/fleet/application/use-cases/` até T007 passar
- [x] T009 [US1] Adicionar `GET/POST /vehicles/:id/maintenance-plans`, `PATCH/DELETE /maintenance-plans/:id` (`UuidParamPipe(FleetErrors.planNotFound)`) em `maintenance.controller.ts`, com casos em `apps/api/test/maintenance.e2e-spec.ts` (201, 409, 400, 404 outra frota, 403 motorista, 204)
- [x] T010 [P] [US1] Criar `web/models/manutencao.model.ts` e `web/services/manutencao.service.ts` (`planos(veiculoId)` com `httpResource`; `criar`, `alterarIntervalo`, `excluir`, `registrarExecucao`)
- [x] T011 [US1] Criar `web/components/planos-manutencao/` (lista com tipo, "a cada X km", última em Y km · data, próxima, chip "faltam N km"/"atrasada há N km"; diálogo "Novo plano" com tipo, intervalo, última km e data; "Alterar intervalo"; "Excluir" com `confirmar-exclusao`) com `planos-manutencao.spec.ts`, usado em `web/pages/veiculo-detalhe/` só para o dono

---

## Phase 4: User Story 2 - Registrar execução (Priority: P1)

**Goal**: registrar a manutenção feita e recalcular a próxima.

**Independent Test**: plano atrasado, registrar aos 50.100 → próxima 60.100, "em dia".

- [x] T012 [P] [US2] Testar `RegisterMaintenanceDone` em `register-maintenance-done.spec.ts`: atualiza última km/data e situação; km menor que a última ou maior que o atual → `INVALID_DONE_KM` com os limites na mensagem; sem data vale hoje; data futura → `INVALID_DONE_DATE`; outra frota → `PLAN_NOT_FOUND`
- [x] T013 [US2] Implementar `RegisterMaintenanceDone` e `POST /maintenance-plans/:id/done` (200) até T012 passar, com caso em `maintenance.e2e-spec.ts`
- [x] T014 [US2] Adicionar ao `web/components/planos-manutencao/` o diálogo "Registrar execução" (km com mínimo = última e máximo = atual, data padrão hoje) com caso em `planos-manutencao.spec.ts`

---

## Phase 5: User Story 3 - E-mail diário de alertas (Priority: P1) 🎯 Critério de pronto

**Goal**: um resumo por dono com os alertas novos, sem repetir.

**Independent Test**: seguro em 10 dias + óleo atrasado → um e-mail com os dois; segunda rodada → nada.

- [x] T015 [P] [US3] Criar `api/modules/alerts/domain/alert.ts` (`documentMilestone(days)`: D30 16..30, D15 8..15, D7 0..7, OVERDUE < 0, `null` acima de 30; textos "vence hoje", "vence em N dias", "venceu há N dias" com a data `dd/mm/aaaa`, "faltam N km", "atrasada há N km" com "próxima aos X km") e `open-alerts.ts` (`openAlerts({ vehicles, drivers, plans }, now)` → `Alert[]` ordenados) com `alert.spec.ts` e `open-alerts.spec.ts` (marcos nas bordas 31/30/16/15/8/7/0/-1; ordem; plano OK e documento sem data não geram alerta)
- [x] T016 [P] [US3] Criar `alertsSummaryMail({ to, name, fleetName, alerts, link })` ("Resumo de alertas", grupos Documentos/CNH/Manutenção só com itens, HTML escapado + texto, botão "Abrir painel") em `api/modules/mail/application/templates/alerts-email.ts` com `alerts-email.spec.ts`
- [x] T017 [US3] Criar `api/modules/alerts/application/ports/alert-log-repository.ts` (`sentKeys(fleetId, keys)` → conjunto de `kind|targetId|milestone` já avisados; `record(fleetId, alerts, sentAt)`; token `ALERT_LOG_REPOSITORY`), `alerts-deps.ts` (`vehicles`, `drivers`, `plans`, `owners` = `UserRepository`, `alertLogs`, `mail`, `clock`, `ids`, `appUrl`) e `api/modules/alerts/testing/in-memory-alert-log.repository.ts`
- [x] T018 [US3] Testar `RunDailyAlerts` em `api/modules/alerts/application/use-cases/run-daily-alerts.spec.ts`: um e-mail por dono com os itens novos; segunda rodada no mesmo dia → 0 e-mails; marco novo (15 → 7 dias, próxima → atrasada) reenvia só o item novo; documento renovado gera aviso do novo ciclo; frota sem novidade não recebe; frota de dono pendente não é verificada; motorista removido e plano excluído não geram alerta; duas frotas sem mistura; `send` com `false` ou exceção não registra e não impede a próxima frota; devolve `{ fleets, emails, alerts }`
- [x] T019 [US3] Implementar `RunDailyAlerts` até T018 passar
- [x] T020 [US3] Criar `api/modules/alerts/infrastructure/` (`persistence/prisma-alert-log.repository.ts` com `createMany({ skipDuplicates: true })`; `daily-alerts.job.ts` com `@Cron('0 7 * * *', { timeZone: 'America/Sao_Paulo' })` que loga o resultado; `http/dev-alerts.controller.ts` `POST /dev/run-alerts` com `@Public()` + `DevOnlyGuard`; `alerts.module.ts` importando `FleetModule` e `IdentityModule`); `ScheduleModule.forRoot()` e `AlertsModule` em `api/app.module.ts`; dublê do `ALERT_LOG_REPOSITORY` em `create-test-app.ts`; casos em `apps/api/test/alerts.e2e-spec.ts` (dev roda e envia um resumo; segunda vez 0; `NODE_ENV=production` → 404)
- [x] T021 [US3] Criar `apps/api/test/alerts.db-e2e-spec.ts` (banco `_test` + Mailpit): dono com seguro em 10 dias e plano atrasado; `POST /dev/run-alerts` duas vezes → um único "Resumo de alertas" no Mailpit com os dois itens e 2 linhas em `alert_logs`

---

## Phase 6: User Story 4 - Alertas no painel (Priority: P2)

**Goal**: o dono vê os alertas abertos no painel.

**Independent Test**: documento vencido, CNH vencendo e manutenção próxima → três alertas ordenados.

- [x] T022 [P] [US4] Testar `ListOpenAlerts` em `list-open-alerts.spec.ts` (só a frota do ator; ordem por gravidade e urgência; inclui já avisados; resolve ao renovar/registrar) e implementar em `api/modules/alerts/application/use-cases/list-open-alerts.ts`
- [x] T023 [US4] Criar `api/modules/alerts/infrastructure/http/alerts.controller.ts` (`GET /alerts`, `@Roles('OWNER')`) com casos em `alerts.e2e-spec.ts` (200 ordenado, 403 motorista, isolamento entre frotas)
- [x] T024 [US4] Criar `web/models/alerta.model.ts`, `web/services/alertas.service.ts` e `web/components/lista-alertas/` (chip de gravidade, título, detalhe, link; vazio "Nenhum alerta. Tudo em dia.") com `lista-alertas.spec.ts`; cartão "Alertas" no topo de `web/pages/painel/` com caso em `painel.spec.ts`

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T025 [P] Atualizar `README.md`: rotas de planos, `/api/alerts`, `/api/dev/run-alerts`, horário do job e o roteiro "Testar manutenção e alertas à mão"
- [ ] T026 [P] Rodar `npm run lint -w api` e `npx prettier --check .` sem erros
- [ ] T027 Rodar `npm test` na raiz e `ng build` do front, tudo verde
- [ ] T028 Com Docker, Postgres e Mailpit no ar: `npm run db:migrate -w api`, `npm run test:e2e:db -w api` e o roteiro manual de `quickstart.md`, anotando o resultado em "Validação"
- [ ] T029 Mudar o status para `Implemented` em `specs/005-manutencao-alertas/spec.md` depois da T028

---

## Dependencies & Execution Order

- T001 → T002–T005 (paralelas) → T006 → histórias.
- US1 (T007–T011) → US2 (T012–T014).
- US3 depende de T002–T006; T015–T017 em paralelo; T018 → T019 → T020 → T021.
- US4 depende de T015 e T020.
- Polish no fim; T028–T029 ficam com o usuário.

## Implementation Strategy

1. Fundação + US1 + US2: planos funcionando no detalhe do veículo.
2. US3: verificação, e-mail e job → critério de pronto.
3. US4 + polish.
