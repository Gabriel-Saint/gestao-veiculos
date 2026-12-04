---
description: 'Lista de tarefas da feature 003-veiculos'
---

# Tasks: Veículos

**Input**: Design documents from `specs/003-veiculos/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: incluídos (constituição, princípio V). Testes de cada história vêm antes da implementação.

**Organization**: US1 = cadastrar e listar, US2 = hodômetro e histórico, US5 = isolamento entre frotas (as três
P1, formam o MVP e o critério de pronto), US3 = vencimentos, US4 = editar e excluir.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência pendente)
- Caminhos: `apps/api/src/...` abreviado como `api/...`, `apps/web/src/app/...` como `web/...`

---

## Phase 1: Setup

- [x] T001 Registrar o locale `pt` (`registerLocaleData(localePt)`) e `{ provide: LOCALE_ID, useValue: 'pt-BR' }` em `web/app.config.ts`, para `number` e `date` no formato brasileiro (R12)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: tabelas, domínio do veículo, porta, guard de papel e esqueleto do módulo `fleet`.

- [x] T002 Adicionar `Vehicle` (`vehicles`: `fleet_id` FK cascade, `plate` text, `model` text, `year` int, `current_km` int, `licensing_due`/`ipva_due`/`insurance_due` `@db.Date` opcionais, `UNIQUE (fleet_id, plate)`) e `OdometerReading` (`odometer_readings`: `vehicle_id` FK cascade, `km` int, `read_by` FK `users` `SET NULL`, `read_at` timestamptz, `UNIQUE (vehicle_id, km)`) em `apps/api/prisma/schema.prisma`, todas com `id uuid`, `created_at`, `updated_at`, e gerar `apps/api/prisma/migrations/<ts>_veiculos/migration.sql` (diff a partir da migration da 002)
- [x] T003 [P] Criar `api/shared/domain/local-date.ts` (`localDate(now, 'America/Sao_Paulo')` → `"YYYY-MM-DD"` via `Intl.DateTimeFormat`, `daysBetween(a, b)`, `yearOf(date)`) com `local-date.spec.ts` (23h de Brasília = 02h UTC do dia seguinte continua no mesmo dia)
- [x] T004 [P] Criar `api/shared/infrastructure/http/roles.decorator.ts` (`@Roles(...roles)`) e `roles.guard.ts` (sem metadado passa; papel fora da lista → `DomainError('FORBIDDEN_ROLE', 'Acesso permitido só ao dono da frota', 'forbidden')`) com `roles.guard.spec.ts`, e registrar como `APP_GUARD` logo depois do `JwtAuthGuard` em `api/modules/identity/infrastructure/identity.module.ts`
- [x] T005 [P] Criar `api/shared/infrastructure/http/uuid-param.pipe.ts` (`UuidParamPipe(notFound: () => DomainError)`: id que não é UUID lança o erro recebido) com `uuid-param.pipe.spec.ts`
- [x] T006 [P] Criar `api/modules/fleet/domain/errors.ts` (`FleetErrors` com `INVALID_PLATE`, `INVALID_MODEL`, `INVALID_YEAR`, `INVALID_KM`, `INVALID_DUE_DATE` → validation; `PLATE_TAKEN` → conflict; `KM_NOT_INCREASING` (mensagem com o km atual formatado "45.350 km") → unprocessable; `VEHICLE_NOT_FOUND` "Veículo não encontrado" → not_found) e `plate.ts` (normaliza maiúsculas sem hífen/espaços; aceita `^[A-Z]{3}\d[A-Z]\d{2}$` ou `^[A-Z]{3}\d{4}$`; `display` "ABC1D23" ou "ABC-1234") com `plate.spec.ts`
- [x] T007 [P] Criar `api/modules/fleet/domain/document-status.ts` (`documentStatus(due, today)` → `{ status: 'NOT_SET'|'OK'|'DUE_SOON'|'OVERDUE', days }`, `DUE_SOON` de 0 a 30 dias, `OVERDUE` < 0; `attentionOf(documents)` → pior `DUE_SOON`/`OVERDUE` de menor `days` ou `null`) com `document-status.spec.ts` (hoje, 30, 31 dias, ontem, nulo)
- [x] T008 Criar `api/modules/fleet/domain/odometer-reading.ts` e `vehicle.ts` (`Vehicle.register(...)` → `{ vehicle, reading }` com a leitura inicial; `update(changes, today)`; `recordReading(km, authorId, now, id)`; regras: modelo 1–100 após trim, ano 1950..ano atual+1, km inteiro 0..9.999.999, datas 2000-01-01..2100-12-31 ou `null`) com `vehicle.spec.ts` usando `FixedClock`
- [x] T009 Criar `api/modules/fleet/application/ports/vehicle-repository.ts` (métodos do data-model.md, todos com `fleetId`; token `VEHICLE_REPOSITORY`), `fleet-deps.ts` (`vehicles`, `clock`, `ids`), `vehicle-view.ts` (`toVehicleSummary(vehicle, today)` e `toVehicleDetail(...)` no formato de `contracts/vehicles-api.md`, documentos sempre na ordem LICENSING, IPVA, INSURANCE), com `vehicle-view.spec.ts` escrito antes: 3 documentos sempre presentes e em ordem; `attention` prioriza `OVERDUE` sobre `DUE_SOON`; "hoje" calculado em Brasília (clock às 01h UTC ainda é o dia anterior)
- [x] T010 Criar `api/modules/fleet/testing/in-memory-vehicle.repository.ts` (filtra por `fleetId`, simula `PLATE_TAKEN` e o `UPDATE` condicional do hodômetro, resolve o nome do autor por um mapa `userNames`) e `fleet-test-kit.ts` (`FixedClock` em 2026-12-04T15:00:00Z, `SequentialIds`, repositório, duas frotas `fleet-a`/`fleet-b` e atores `donoA`/`donoB`)
- [x] T011 Criar `api/modules/fleet/infrastructure/persistence/prisma-vehicle.repository.ts` (`create` em transação com a 1ª leitura; `P2002` → `PLATE_TAKEN`; `recordReading` com `updateMany({ where: { id, fleetId, currentKm: { lt: km } } })` + insert na mesma transação, 0 linhas → relê e lança `KM_NOT_INCREASING`; `listReadings` com `include` do autor, `orderBy km desc`, cursor `km < beforeKm`)
- [x] T012 Criar `api/modules/fleet/infrastructure/fleet.module.ts` (liga `VEHICLE_REPOSITORY` ao Prisma, `FLEET_DEPS` e os casos de uso), `http/vehicles.controller.ts` vazio com `@Controller('vehicles') @Roles('OWNER')` e `http/vehicles.schemas.ts`; importar em `api/app.module.ts`; em `apps/api/test/create-test-app.ts` sobrepor `VEHICLE_REPOSITORY` pelo em memória e expor `vehicles` e um helper `tokenFor(actor)` que assina um access token
- [ ] T013 [P] Criar `web/models/veiculo.model.ts` (tipos do contrato), `web/pipes/placa.pipe.ts` (formata a placa digitada no campo e normaliza para a busca; a exibição usa o `plateDisplay` da API) e `web/validators/placa.validator.ts` (mesmas regras do `Plate`) com `placa.pipe.spec.ts` e `placa.validator.spec.ts`; adicionar o link "Veículos" na toolbar de `web/layouts/layout-logado/`

**Checkpoint**: `npm test` passa; `/api/vehicles` existe, exige login e papel de dono.

---

## Phase 3: User Story 1 - Cadastrar e listar (Priority: P1) 🎯 MVP

**Goal**: o dono cadastra veículos e os vê na lista da frota.

**Independent Test**: cadastrar "ABC1D23"/Fiat Strada/2022/45.000 km e vê-lo na lista; placa repetida recusada.

- [x] T014 [P] [US1] Testar `CreateVehicle` em `api/modules/fleet/application/use-cases/create-vehicle.spec.ts`: cria com a leitura inicial (autor = ator, data = clock); normaliza "abc-1234"; placa inválida → `INVALID_PLATE`; placa repetida na frota (com ou sem hífen) → `PLATE_TAKEN`; mesma placa em outra frota é aceita; ano 1949 e ano atual+2 → `INVALID_YEAR`
- [x] T015 [P] [US1] Testar `ListVehicles` em `list-vehicles.spec.ts`: só os da frota do ator, ordenados por placa, no formato `VehicleSummary`
- [x] T016 [US1] Implementar `CreateVehicle` e `ListVehicles` em `api/modules/fleet/application/use-cases/` até T014–T015 passarem
- [x] T017 [US1] Adicionar `CreateVehicleBody` (Zod `strict`: `plate`, `model`, `year` int, `currentKm` int, datas `"YYYY-MM-DD"` opcionais/nulas) e as rotas `GET /vehicles` (200) e `POST /vehicles` (201 `VehicleDetail`) em `vehicles.controller.ts`, com os casos em `apps/api/test/vehicles.e2e-spec.ts` (401 sem token, 201, 409 placa repetida, 400 corpo inválido)
- [ ] T018 [P] [US1] Criar `web/components/campo-placa/` (input com `mat-form-field`, maiúsculas e hífen automático no formato antigo enquanto digita, erros do `placaValidator`) com `campo-placa.spec.ts`
- [ ] T019 [US1] Criar `web/services/veiculos.service.ts` (`lista = httpResource<VeiculoResumo[]>('/api/vehicles')`, `criar(dados)`), `web/pages/veiculos/` (tabela com `plateDisplay`, modelo, ano, km `number`; busca por `signal` + `computed` sem acento por placa ou modelo; estado vazio com "Cadastrar o primeiro veículo"; `mat-progress-bar` enquanto carrega; botão "Novo veículo") com `veiculos.spec.ts`
- [ ] T020 [US1] Criar `web/pages/veiculo-form/` no modo novo (placa, modelo, ano, km inicial, 3 datas opcionais com `matDatepicker`; 409 → erro no campo placa; salvar → `/veiculos/:id`) com `veiculo-form.spec.ts`, e as rotas `/veiculos` e `/veiculos/novo` no layout logado em `web/app.routes.ts`

**Checkpoint**: US1 funciona sozinha pela interface e pela API.

---

## Phase 4: User Story 2 - Hodômetro e histórico (Priority: P1) 🎯 Critério de pronto

**Goal**: registrar leituras só crescentes e ver o histórico com data e autor.

**Independent Test**: abrir um veículo, registrar 45.350 km e ver a leitura no topo; 45.000 recusado.

- [x] T021 [P] [US2] Testar `RecordOdometerReading` em `record-odometer-reading.spec.ts`: maior que o atual grava e atualiza `currentKm`; igual ou menor → `KM_NOT_INCREASING` com "45.350 km" na mensagem e nada muda; km fracionado ou acima de 9.999.999 → `INVALID_KM`; veículo de outra frota → `VEHICLE_NOT_FOUND`
- [x] T022 [P] [US2] Testar `GetVehicle` e `ListOdometerReadings` em `get-vehicle.spec.ts` e `list-odometer-readings.spec.ts`: detalhe traz a 1ª página (50) do histórico; ordem km decrescente com autor; `beforeKm` pagina e `nextBeforeKm` é `null` na última página
- [x] T023 [US2] Implementar `GetVehicle`, `RecordOdometerReading` e `ListOdometerReadings` até T021–T022 passarem
- [x] T024 [US2] Adicionar `GET /vehicles/:id` (com `UuidParamPipe`), `POST /vehicles/:id/odometer` (201) e `GET /vehicles/:id/odometer?beforeKm&limit` (limite 1..100, padrão 50) em `vehicles.controller.ts`, com os casos em `vehicles.e2e-spec.ts` (201, 422 `KM_NOT_INCREASING`, 404 id malformado)
- [x] T025 [US2] Criar `apps/api/test/vehicles.db-e2e-spec.ts` (banco `_test`): dois donos reais via API; cadastro com placa repetida concorrente → um 201 e um 409; 10 leituras simultâneas crescentes no mesmo veículo → histórico estritamente crescente e `currentKm` = maior aceita; truncar `vehicles` e `odometer_readings` no `test/global-setup.db.ts`
- [ ] T026 [US2] Criar `web/pages/veiculo-detalhe/` (dados, histórico com km, data/hora `date:'short'` e autor, "Ver mais" com `nextBeforeKm`, formulário "Registrar leitura" com mínimo sugerido = atual + 1 e erro 422 exibido) com `veiculo-detalhe.spec.ts`; adicionar `detalhe(id)` (`httpResource` reativo ao id), `registrarLeitura` e `maisLeituras` ao `VeiculosService`; rota `/veiculos/:id`

**Checkpoint**: critério de pronto parcial: cadastrar, registrar leituras e ver o histórico.

---

## Phase 5: User Story 5 - Isolamento entre frotas (Priority: P1)

**Goal**: um dono nunca vê nem altera veículo de outra frota; motorista recusado.

**Independent Test**: dono B não vê o veículo de A na lista e recebe 404 em todas as rotas dele.

- [x] T027 [US5] Adicionar em `vehicles.e2e-spec.ts` o bloco de isolamento: veículo do dono A; dono B não o vê em `GET /vehicles` e recebe 404 idêntico (mesmo corpo) em `GET`, `PATCH`, `DELETE`, `POST/GET odometer` dele, e o veículo de A continua igual; usuário `DRIVER` recebe 403 `FORBIDDEN_ROLE` em `GET /vehicles`
- [ ] T028 [US5] Mostrar "Veículo não encontrado" com link para `/veiculos` quando a API responder 404 em `web/pages/veiculo-detalhe/` e `web/pages/veiculo-form/`, com caso no `veiculo-detalhe.spec.ts`

**Checkpoint**: MVP completo (US1 + US2 + US5) e critério de pronto atendido.

---

## Phase 6: User Story 3 - Vencimentos (Priority: P2)

**Goal**: ver de relance documentos vencidos ou vencendo em 30 dias.

**Independent Test**: seguro em 10 dias e IPVA vencido ontem aparecem destacados na lista com o texto certo.

- [x] T029 [P] [US3] Testar em `list-vehicles.spec.ts` e `get-vehicle.spec.ts` que os estados chegam pela lista e pelo detalhe: seguro em 10 dias → `DUE_SOON` com `days` 10; IPVA de ontem → `OVERDUE` com `days` -1 e vira o `attention`; vencimentos a mais de 30 dias ou vazios → `attention` `null`
- [ ] T030 [P] [US3] Criar `web/components/estado-documento/` (chip por estado: "venceu há N dias" com cor de erro, "vence em N dias"/"vence hoje" com cor terciária, "em dia", "não informado"; singular para 1 dia) com `estado-documento.spec.ts`
- [ ] T031 [US3] Usar `estado-documento` na coluna "Vencimentos" de `web/pages/veiculos/` (chip do `attention` com o nome do documento) e na seção de vencimentos de `web/pages/veiculo-detalhe/` (os 3 documentos)
- [ ] T032 [US3] Adicionar em `web/pages/painel/` o cartão "Veículos" (total, quantos com `OVERDUE`, quantos com `DUE_SOON`, link para `/veiculos`) lendo `VeiculosService.lista`, com `painel.spec.ts`

---

## Phase 7: User Story 4 - Editar e excluir (Priority: P2)

**Goal**: corrigir dados e remover veículos.

**Independent Test**: editar modelo e seguro e ver na lista; excluir outro após confirmar.

- [x] T033 [P] [US4] Testar `UpdateVehicle` em `update-vehicle.spec.ts`: altera placa/modelo/ano/datas; `null` limpa a data; placa de outro veículo da frota → `PLATE_TAKEN`; manter a própria placa é aceito; outra frota → `VEHICLE_NOT_FOUND`
- [x] T034 [P] [US4] Testar `DeleteVehicle` em `delete-vehicle.spec.ts`: remove o veículo e as leituras; segunda vez → `VEHICLE_NOT_FOUND`
- [x] T035 [US4] Implementar `UpdateVehicle` e `DeleteVehicle`, `UpdateVehicleBody` (Zod `strict`, parcial, sem `currentKm`) e as rotas `PATCH /vehicles/:id` (200) e `DELETE /vehicles/:id` (204), com os casos em `vehicles.e2e-spec.ts` (400 se enviar `currentKm`, 409, 204 e 404 depois)
- [ ] T036 [US4] Modo edição em `web/pages/veiculo-form/` (rota `/veiculos/:id/editar`, carrega o veículo, km só leitura com a dica "muda por uma nova leitura", salvar → detalhe) e `web/components/confirmar-exclusao/` (`MatDialog` "Excluir o veículo {placa}? O histórico de leituras também será apagado.") usado em `veiculo-detalhe` (confirmar → `/veiculos` + snackbar), com casos nos specs

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T037 [P] Atualizar `README.md`: rotas `/api/vehicles` e o roteiro manual de veículos
- [ ] T038 [P] Rodar `npm run lint -w api` e `npx prettier --check .` e corrigir
- [ ] T039 Rodar `npm test` na raiz e `ng build` do front, confirmando que passam sem Docker
- [ ] T040 Com Docker, Postgres e Mailpit no ar: `npm run db:migrate`, `npm run test:e2e:db -w api` e o `quickstart.md` à mão, incluindo a lista com 200 veículos criados por script (SC-005); registrar o resultado na seção "Validação" do quickstart
- [ ] T041 Mudar o status para `Implemented` em `specs/003-veiculos/spec.md`

---

## Dependencies & Execution Order

- **Setup (1)** → **Foundational (2)** → histórias.
- **US1** depende da Phase 2. **US2** depende da US1 (veículo criado; `VeiculosService`). **US5** depende da US2
  (todas as rotas de leitura existirem). **US3** depende da US1 (lista) e da US2 (detalhe). **US4** depende da
  US2 (detalhe e form).
- **T025** e **T040** exigem Postgres.
- Dentro da Phase 2: T002 antes de T011; T006–T007 antes de T008; T003, T007 e T008 antes de T009; T009 antes de T010–T012.

### Parallel Opportunities

- T003 ∥ T004 ∥ T005 ∥ T006 ∥ T007 ∥ T013.
- US1: T014 ∥ T015; T018 em paralelo com a API.
- US2: T021 ∥ T022.
- US3: T029 ∥ T030. US4: T033 ∥ T034.

## Implementation Strategy

1. Setup + Foundational → módulo `fleet` no ar, protegido por papel.
2. US1 → cadastro e lista (MVP de dados).
3. US2 → hodômetro e histórico.
4. US5 → isolamento provado (MVP e critério de pronto completos).
5. US3 → destaques de vencimento e painel.
6. US4 → editar e excluir.
7. Polish → README, validação e PR da `003-veiculos`.

## Notes

- Commits curtos, em português, sem `Co-Authored-By`; a migration vai no mesmo commit do schema (T002).
- Escopo de commit: `fleet` na API, `web` no front, `db` para schema/migration, `specs` para documentos.
