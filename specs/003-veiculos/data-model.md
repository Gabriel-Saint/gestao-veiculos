# Data Model: Veículos

Tabelas novas em `gestao_veiculos`, todas com `id uuid`, `created_at`, `updated_at` (constituição).

## vehicles

| Coluna        | Tipo        | Regras                                                           |
| ------------- | ----------- | ---------------------------------------------------------------- |
| id            | uuid PK     | gerado pela aplicação (`IdGenerator`)                            |
| fleet_id      | uuid FK     | → `fleets.id`, `ON DELETE CASCADE`; vem sempre do token          |
| plate         | text        | normalizada (`ABC1D23` ou `ABC1234`); `UNIQUE (fleet_id, plate)` |
| model         | text        | 1–100 caracteres após trim                                       |
| year          | int         | 1950 ≤ year ≤ ano atual (Brasília) + 1                           |
| current_km    | int         | 0–9.999.999; só aumenta, e só por leitura                        |
| licensing_due | date null   | 2000-01-01 a 2100-12-31                                          |
| ipva_due      | date null   | idem                                                             |
| insurance_due | date null   | idem                                                             |
| created_at    | timestamptz | default now()                                                    |
| updated_at    | timestamptz | atualizado a cada escrita                                        |

Índices: `UNIQUE (fleet_id, plate)` (também serve à listagem por frota ordenada por placa).

## odometer_readings

| Coluna     | Tipo         | Regras                                            |
| ---------- | ------------ | ------------------------------------------------- |
| id         | uuid PK      |                                                   |
| vehicle_id | uuid FK      | → `vehicles.id`, `ON DELETE CASCADE`              |
| km         | int          | maior que todas as leituras anteriores do veículo |
| read_by    | uuid FK null | → `users.id`, `ON DELETE SET NULL`                |
| read_at    | timestamptz  | definido pelo sistema (`Clock`)                   |
| created_at | timestamptz  |                                                   |
| updated_at | timestamptz  |                                                   |

Índices: `UNIQUE (vehicle_id, km)` (garante ordem estrita e serve ao cursor `beforeKm`).

## Domínio (`modules/fleet/domain`)

- **Plate** (value object): `create(raw)`, `value`, `display`, `equals`.
- **Vehicle** (agregado): `id`, `fleetId`, `plate`, `model`, `year`, `currentKm`, `documents`
  (`licensing`, `ipva`, `insurance` → `string | null`).
  - `Vehicle.register({ id, fleetId, plate, model, year, km, documents, authorId, now })` → `{ vehicle,
reading }` (a primeira leitura, FR-008).
  - `update(changes, now)` → valida e aplica placa, modelo, ano, datas.
  - `recordReading(km, authorId, now, id)` → `OdometerReading`; `km <= currentKm` → `KM_NOT_INCREASING`.
- **OdometerReading**: `id`, `vehicleId`, `km`, `readBy`, `readAt`.
- **documentStatus(due, today)** → `{ status, days }`; **worstDocument(vehicle, today)** → documento com
  pior estado (ou `null` se todos `NOT_SET`/`OK`).

## Erros de domínio

| Código            | Tipo          | HTTP | Mensagem                                                     |
| ----------------- | ------------- | ---- | ------------------------------------------------------------ |
| INVALID_PLATE     | validation    | 400  | Placa inválida. Use o formato ABC1D23 ou ABC-1234            |
| INVALID_MODEL     | validation    | 400  | Informe o modelo (até 100 caracteres)                        |
| INVALID_YEAR      | validation    | 400  | Ano deve estar entre 1950 e {ano+1}                          |
| INVALID_KM        | validation    | 400  | Quilometragem deve ser um número inteiro entre 0 e 9.999.999 |
| INVALID_DUE_DATE  | validation    | 400  | Data de vencimento inválida                                  |
| PLATE_TAKEN       | conflict      | 409  | Já existe um veículo com esta placa na sua frota             |
| KM_NOT_INCREASING | unprocessable | 422  | A quilometragem deve ser maior que a atual ({km} km)         |
| VEHICLE_NOT_FOUND | not_found     | 404  | Veículo não encontrado                                       |
| FORBIDDEN_ROLE    | forbidden     | 403  | Acesso permitido só ao dono da frota                         |

## Porta `VehicleRepository`

```text
list(fleetId)                                   → Vehicle[] (ordenados por placa)
findById(fleetId, id)                           → Vehicle | null
existsPlate(fleetId, plate, exceptId?)          → boolean
create(vehicle, firstReading)                   → void   (transação; P2002 → PLATE_TAKEN)
update(vehicle)                                 → void   (P2002 → PLATE_TAKEN)
delete(fleetId, id)                             → boolean
recordReading(fleetId, reading)                 → void   (UPDATE condicional; falha → KM_NOT_INCREASING)
listReadings(fleetId, vehicleId, { beforeKm?, limit }) → ReadingView[] ({ km, readAt, author })
```
