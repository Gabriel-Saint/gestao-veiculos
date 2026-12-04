# Implementation Plan: Veículos

**Branch**: `003-veiculos` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-veiculos/spec.md`

## Summary

Criar o contexto `fleet` da API com o agregado `Vehicle` (placa como value object, vencimentos de
documentos, hodômetro só crescente) e o histórico `OdometerReading`. Rotas `/api/vehicles` para listar,
criar, ver, editar e excluir, `/api/vehicles/:id/odometer` para registrar e listar leituras. Toda consulta
filtra pela frota do token; veículo de outra frota, excluído ou com id inválido responde 404 igual. O estado
dos documentos (em dia, vence em breve, vencido) é calculado no domínio com a data de hoje em Brasília e vai
pronto na resposta, para a lista, o painel e, depois, os alertas da 005 usarem a mesma regra. Nesta etapa só
o papel `OWNER` acessa, por um `RolesGuard` em `shared/`. No front entram a lista com busca e destaques, o
formulário com campo de placa formatado, o detalhe com histórico e registro de leitura, e o resumo no painel.
As tabelas `vehicles` e `odometer_readings` entram numa migration desta feature.

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: herdadas da 002. Nenhuma dependência nova na API. No front: mais módulos do Angular
Material (`MatTableModule`, `MatChipsModule`, `MatDialogModule`, `MatProgressBarModule`) e o locale `pt` do
Angular (`registerLocaleData`) para números e datas.

**Storage**: PostgreSQL (`gestao_veiculos`); 2 tabelas novas via Prisma Migrate.

**Testing**: Vitest. Domínio (`Plate`, `Vehicle`, `documentStatus`) e casos de uso com repositório em
memória e `FixedClock`. E2E HTTP com repositório em memória (sem Docker), incluindo o isolamento entre dois
donos. Integração `vehicles.db-e2e-spec.ts` no banco `_test` para placa única e leitura concorrente
(critério de pronto). Front com `HttpTestingController`.

**Target Platform**: máquina local; navegador moderno.

**Project Type**: web application (API + SPA) em monorepo.

**Performance Goals**: lista de 200 veículos e busca em menos de 1 s na percepção do usuário (SC-005): uma
única consulta indexada por `fleet_id`, busca filtrada no navegador.

**Constraints**: frota sempre do token; respostas 404 indistinguíveis (SC-004); hodômetro estritamente
crescente mesmo com requisições simultâneas (SC-003); "hoje" no fuso `America/Sao_Paulo`.

**Scale/Scope**: 7 rotas, 3 telas novas + painel, 2 tabelas, até algumas centenas de veículos por frota.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                                                                                           | Status |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Hexagonal             | `modules/fleet/{domain,application,infrastructure}`; domínio sem Nest/Prisma; portas `VehicleRepository`, `Clock`, `IdGenerator`; Prisma só no adaptador      | ✅     |
| II. Front moderno        | Páginas standalone `OnPush` com lazy loading, `httpResource` para leitura, signals para busca, `input()` nos componentes, pipe e validator de placa, Material | ✅     |
| III. Dados por frota     | `vehicles.fleet_id`; todo método do repositório recebe `fleetId` do `Actor`; outra frota → 404 igual ao inexistente                                           | ✅     |
| IV. E-mail só pela porta | Feature não envia e-mail (avisos de vencimento são da 005)                                                                                                    | ✅     |
| V. Testes                | Testes de domínio e de cada caso de uso com `FixedClock`; e2e HTTP; integração no banco `_test`                                                               | ✅     |
| VI. Segurança            | Rotas exigem JWT (guard global) e papel `OWNER` (`RolesGuard`); id de rota validado como UUID                                                                 | ✅     |
| VII. Simplicidade        | Sem paginação da lista; busca no navegador; histórico paginado por cursor de km; sem soft delete                                                              | ✅     |

**Pós-design (Phase 1)**: reavaliado após `data-model.md` e `contracts/`. O `RolesGuard` vai para `shared/`
porque a 004 o reutiliza; não é abstração especulativa, a spec já exige recusar motoristas (FR-017).

## Project Structure

### Documentation (this feature)

```text
specs/003-veiculos/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── vehicles-api.md
│   └── web-routes.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── prisma/
│   ├── schema.prisma                      # + Vehicle, OdometerReading
│   └── migrations/<ts>_veiculos/migration.sql
├── src/
│   ├── shared/
│   │   ├── domain/local-date.ts           # data de hoje em America/Sao_Paulo (YYYY-MM-DD)
│   │   └── infrastructure/http/{roles.decorator.ts, roles.guard.ts, uuid-param.pipe.ts}
│   └── modules/fleet/
│       ├── domain/{plate.ts, vehicle.ts, odometer-reading.ts, document-status.ts, errors.ts}
│       ├── application/
│       │   ├── ports/vehicle-repository.ts
│       │   ├── fleet-deps.ts
│       │   ├── vehicle-view.ts            # DTO de saída com placa formatada e estados
│       │   └── use-cases/{create-vehicle, list-vehicles, get-vehicle, update-vehicle,
│       │                  delete-vehicle, record-odometer-reading, list-odometer-readings}.ts
│       ├── infrastructure/
│       │   ├── http/{vehicles.controller.ts, vehicles.schemas.ts}
│       │   ├── persistence/prisma-vehicle.repository.ts
│       │   └── fleet.module.ts
│       └── testing/{in-memory-vehicle.repository.ts, fleet-test-kit.ts}
└── test/
    ├── vehicles.e2e-spec.ts               # HTTP com repositório em memória, dois donos
    └── vehicles.db-e2e-spec.ts            # banco _test: placa única e leituras concorrentes

apps/web/src/app/
├── models/veiculo.model.ts
├── services/veiculos.service.ts
├── validators/placa.validator.ts          # + spec
├── pipes/placa.pipe.ts                    # + spec
├── components/{campo-placa, estado-documento, confirmar-exclusao}/
└── pages/{veiculos, veiculo-form, veiculo-detalhe}/  # + painel atualizado
```

**Structure Decision**: o contexto `fleet` nasce aqui com veículos e hodômetro; motoristas (004) e planos de
manutenção (005) entram no mesmo contexto. `localDate` fica em `shared/domain` porque a 005 usa a mesma
noção de "hoje". `RolesGuard`, `@Roles()` e o pipe de UUID ficam em `shared/infrastructure/http` junto dos
decorators da 002.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
