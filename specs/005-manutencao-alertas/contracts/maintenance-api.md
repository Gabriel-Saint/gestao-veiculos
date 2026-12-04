# Contrato: API de planos de manutenção

Só `OWNER` (motorista → 403 `FORBIDDEN_ROLE`). Veículo ou plano de outra frota, ou id malformado → 404.

### `MaintenancePlanView`

```json
{
  "id": "uuid",
  "vehicleId": "uuid",
  "type": "OIL_CHANGE",
  "intervalKm": 10000,
  "lastDoneKm": 40000,
  "lastDoneAt": "2026-06-01",
  "nextKm": 50000,
  "remainingKm": 400,
  "status": "DUE_SOON"
}
```

`remainingKm` negativo = passou da próxima (`OVERDUE`). Lista ordenada por `remainingKm` crescente.

| Método | Rota                                  | Corpo                                                    | Resposta                                                                                 |
| ------ | ------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| GET    | `/api/vehicles/:id/maintenance-plans` | —                                                        | 200 `MaintenancePlanView[]`; 404 `VEHICLE_NOT_FOUND`                                     |
| POST   | `/api/vehicles/:id/maintenance-plans` | `{ type, intervalKm, lastDoneKm, lastDoneAt? }` (strict) | 201; 409 `PLAN_TYPE_TAKEN`; 400 `INVALID_INTERVAL`/`INVALID_DONE_KM`/`INVALID_DONE_DATE` |
| PATCH  | `/api/maintenance-plans/:id`          | `{ intervalKm }` (strict)                                | 200; 404 `PLAN_NOT_FOUND`                                                                |
| DELETE | `/api/maintenance-plans/:id`          | —                                                        | 204; 404 `PLAN_NOT_FOUND`                                                                |
| POST   | `/api/maintenance-plans/:id/done`     | `{ km, date? }` (strict)                                 | 200 `MaintenancePlanView`; 400 `INVALID_DONE_KM`/`INVALID_DONE_DATE`                     |

`lastDoneAt` e `date` em `YYYY-MM-DD`; ausentes valem hoje (São Paulo).
