# Data Model: Manutenção e alertas

## Tabelas novas

### `maintenance_plans`

| Coluna       | Tipo        | Regra                                                        |
| ------------ | ----------- | ------------------------------------------------------------ |
| id           | uuid PK     |                                                              |
| vehicle_id   | uuid        | FK `vehicles.id`, `ON DELETE CASCADE`                        |
| type         | enum        | `OIL_CHANGE`, `TIRES`, `REVIEW`; unique `(vehicle_id, type)` |
| interval_km  | int         | 500..200.000                                                 |
| last_done_km | int         | 0..km atual do veículo                                       |
| last_done_at | date        | não futura (dia de hoje em São Paulo)                        |
| created_at   | timestamptz |                                                              |
| updated_at   | timestamptz |                                                              |

### `alert_logs`

| Coluna     | Tipo        | Regra                                                                      |
| ---------- | ----------- | -------------------------------------------------------------------------- |
| id         | uuid PK     |                                                                            |
| fleet_id   | uuid        | FK `fleets.id`, `ON DELETE CASCADE`                                        |
| kind       | enum        | `DOCUMENT`, `CNH`, `MAINTENANCE`                                           |
| target_id  | text        | `vehicleId:IPVA`, `driverId` ou `planId`                                   |
| milestone  | text        | `D30@2026-12-14`, `D15@…`, `D7@…`, `OVERDUE@…`, `SOON@50000`, `LATE@50000` |
| sent_at    | timestamptz |                                                                            |
| created_at | timestamptz |                                                                            |
| updated_at | timestamptz |                                                                            |

Unique `(kind, target_id, milestone)`; índice `(fleet_id)`.

## Domínio

### `MaintenancePlan` (fleet)

- `create({ id, vehicleId, type, intervalKm, lastDoneKm, lastDoneAt }, vehicle, now)`: intervalo inteiro
  500..200.000; `lastDoneKm` inteiro 0..`vehicle.currentKm`; `lastDoneAt` `YYYY-MM-DD` ≥ 2000-01-01 e ≤ hoje.
- `changeInterval(km)`; `registerDone(km, date, vehicle, now)`: `lastDoneKm ≤ km ≤ currentKm`, data ≤ hoje.
- `nextKm`; `state(currentKm)` → `{ nextKm, remainingKm, status: 'OK'|'DUE_SOON'|'OVERDUE' }` (janela 500).

### Alertas (alerts)

- `Alert = { kind, targetId, milestone, severity: 'DUE_SOON'|'OVERDUE', title, detail, link, urgency }`.
- `documentMilestone(days)`: `D30` 16..30, `D15` 8..15, `D7` 0..7, `OVERDUE` < 0, nenhum acima de 30.
- `openAlerts({ vehicles, drivers, plans }, now)`: alertas atuais ordenados (OVERDUE antes; menor
  `urgency` antes).

## Erros novos

| Código              | HTTP | Mensagem                                                        |
| ------------------- | ---- | --------------------------------------------------------------- |
| `INVALID_INTERVAL`  | 400  | O intervalo deve ser entre 500 e 200.000 km                     |
| `INVALID_DONE_KM`   | 400  | A quilometragem da execução deve ficar entre {última} e {atual} |
| `INVALID_DONE_DATE` | 400  | A data da execução não pode ser no futuro                       |
| `PLAN_TYPE_TAKEN`   | 409  | Este veículo já tem um plano de {tipo}                          |
| `PLAN_NOT_FOUND`    | 404  | Plano de manutenção não encontrado                              |
