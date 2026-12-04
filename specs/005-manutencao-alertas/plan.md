# Implementation Plan: Manutenção e alertas

**Branch**: `005-manutencao-alertas` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-manutencao-alertas/spec.md`

## Summary

No contexto `fleet` entra o agregado `MaintenancePlan` (tipo, intervalo, última execução; próxima e
situação calculadas contra o km atual) com rotas para criar, listar, editar, excluir e registrar execução.
Nasce o contexto `alerts`: uma função pura calcula os alertas abertos de uma frota (documentos, CNH e
manutenção) a partir das portas de repositório da frota; `ListOpenAlerts` serve o painel e
`RunDailyAlerts` percorre as frotas com dono ativo, filtra pelos marcos já avisados em `alert_logs`,
manda um "Resumo de alertas" por dono e só então grava os avisos. Um job `@Cron('0 7 * * *')` no fuso de
São Paulo e a rota `POST /api/dev/run-alerts` (só em desenvolvimento) disparam a verificação. No front, o
detalhe do veículo ganha a seção de planos e o painel, a lista de alertas abertos.

## Technical Context

**Language/Version**: TypeScript 6.0, Node.js 22+ (ESM na API)

**Primary Dependencies**: `@nestjs/schedule` (já instalado na fundação) para o cron. Nenhuma outra.

**Storage**: PostgreSQL; 2 tabelas novas (`maintenance_plans`, `alert_logs`).

**Testing**: Vitest. Domínio (`MaintenancePlan`, marcos de alerta) e casos de uso com repositórios em
memória, `FakeMailSender` e `FixedClock` (ex.: óleo a cada 10.000, último em 40.000, hodômetro 49.600 →
alerta "próxima"); e2e HTTP com dublês; integração `alerts.db-e2e-spec.ts` no banco `_test` + Mailpit
(rodar duas vezes → um e-mail). Front com `HttpTestingController`.

**Target Platform**: máquina local; navegador moderno.

**Project Type**: web application (API + SPA) em monorepo.

**Performance Goals**: verificação de dezenas de frotas em segundos; uma consulta por repositório por
frota.

**Constraints**: "hoje" e 7h em `America/Sao_Paulo`; aviso registrado só após envio aceito; frota do token
em toda rota; falha de uma frota não para as outras.

**Scale/Scope**: 5 rotas de planos, `GET /api/alerts`, `POST /api/dev/run-alerts`, 1 job; seção de planos
no detalhe do veículo e lista de alertas no painel.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Princípio                | Como o plano atende                                                                                                                         | Status |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Hexagonal             | `MaintenancePlan` e marcos no domínio; `alerts/application` usa portas (repositórios da frota, `AlertLogRepository`, `MailSender`, `Clock`) | ✅     |
| II. Front moderno        | Seção de planos e lista de alertas standalone `OnPush` com `httpResource` e signals                                                         | ✅     |
| III. Dados por frota     | Planos acessados pelo veículo da frota do token; `alert_logs.fleet_id`; verificação monta um resumo por frota                               | ✅     |
| IV. E-mail só pela porta | Resumo pela `MailSender`; falha vira log e o aviso não é registrado (tenta de novo amanhã)                                                  | ✅     |
| V. Testes                | Regras com `FixedClock`; e2e; integração no banco `_test` com Mailpit                                                                       | ✅     |
| VI. Segurança            | Rotas de planos e alertas só `OWNER`; `/dev/run-alerts` só em desenvolvimento (`DevOnlyGuard`)                                              | ✅     |
| VII. Simplicidade        | Alertas abertos calculados na hora (sem tabela de alertas); cron dentro da API, sem fila                                                    | ✅     |

**Pós-design (Phase 1)**: reavaliado após `data-model.md` e `contracts/`. A porta `MailSender` passa a
poder informar falha (`false`) para o registro de avisos respeitar FR-010, sem mudar quem já a usa.

## Project Structure

### Documentation (this feature)

```text
specs/005-manutencao-alertas/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/{maintenance-api.md, alerts-api.md, web-routes.md}
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── prisma/{schema.prisma, migrations/<ts>_manutencao_alertas/}
├── src/app.module.ts                               # + ScheduleModule.forRoot(), AlertsModule
├── src/modules/
│   ├── fleet/
│   │   ├── domain/maintenance-plan.ts              # + errors
│   │   ├── application/{ports/maintenance-plan-repository.ts, maintenance-view.ts,
│   │   │                use-cases/{create,list,update,delete}-maintenance-plan.ts,
│   │   │                use-cases/register-maintenance-done.ts}
│   │   ├── infrastructure/{http/maintenance.controller.ts, http/maintenance.schemas.ts,
│   │   │                   persistence/prisma-maintenance-plan.repository.ts}
│   │   └── testing/in-memory-maintenance-plan.repository.ts
│   ├── identity/                                   # UserRepository.listActiveOwners()
│   ├── mail/application/templates/alerts-email.ts  # "Resumo de alertas"
│   └── alerts/
│       ├── domain/{alert.ts, open-alerts.ts}       # marcos e cálculo puro
│       ├── application/{alerts-deps.ts, ports/alert-log-repository.ts,
│       │                use-cases/{list-open-alerts, run-daily-alerts}.ts}
│       ├── infrastructure/{alerts.module.ts, daily-alerts.job.ts,
│       │                   http/{alerts.controller.ts, dev-alerts.controller.ts},
│       │                   persistence/prisma-alert-log.repository.ts}
│       └── testing/in-memory-alert-log.repository.ts
└── test/{maintenance.e2e-spec.ts, alerts.e2e-spec.ts, alerts.db-e2e-spec.ts}

apps/web/src/app/
├── models/{manutencao.model.ts, alerta.model.ts}
├── services/{manutencao.service.ts, alertas.service.ts}
├── components/{planos-manutencao/, lista-alertas/}
└── pages/{veiculo-detalhe (seção de planos), painel (alertas)}
```

**Structure Decision**: planos ficam na `fleet` (são do veículo). `alerts` lê a frota pelas portas de
repositório já existentes (veículos, motoristas, planos) mais `listActiveOwners` da identidade, exportadas
pelos módulos Nest; o domínio de alertas reusa `dueStatus` e a situação do plano da `fleet`.

## Complexity Tracking

Nenhuma violação da constituição a justificar.
