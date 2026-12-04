# Data Model: Motoristas

## Tabelas novas

### `drivers` (perfil do motorista)

| Coluna     | Tipo        | Regra                                                  |
| ---------- | ----------- | ------------------------------------------------------ |
| id         | uuid PK     |                                                        |
| user_id    | uuid unique | FK `users.id`, `ON DELETE CASCADE`                     |
| fleet_id   | uuid        | FK `fleets.id`, `ON DELETE CASCADE`                    |
| cnh_number | text        | exatamente 11 dígitos; unique `(fleet_id, cnh_number)` |
| cnh_due    | date        | obrigatório, entre 2000-01-01 e 2100-12-31             |
| created_at | timestamptz |                                                        |
| updated_at | timestamptz |                                                        |

### `vehicle_drivers` (atribuição N:N)

| Coluna     | Tipo        | Regra                                 |
| ---------- | ----------- | ------------------------------------- |
| id         | uuid PK     |                                       |
| vehicle_id | uuid        | FK `vehicles.id`, `ON DELETE CASCADE` |
| driver_id  | uuid        | FK `drivers.id`, `ON DELETE CASCADE`  |
| created_at | timestamptz |                                       |
| updated_at | timestamptz |                                       |

Unique `(vehicle_id, driver_id)`; índice em `driver_id`. Veículo e motorista são sempre da mesma frota
(garantido pelo caso de uso, que só aceita ids da frota do token).

## Tabelas existentes

- `users`: o motorista é `role = DRIVER`, `status = PENDING` até aceitar, `password_hash` nulo até lá,
  `fleet_id` da frota do dono. Remover o motorista apaga o usuário (cascade em `drivers`, `vehicle_drivers`,
  `auth_tokens`, `refresh_tokens`; `odometer_readings.read_by` vira nulo).
- `auth_tokens`: convite usa `type = INVITE`, expira em 72 h; emitir um novo marca os anteriores como usados.

## Domínio

### `CnhNumber`

- `create(raw)`: remove não dígitos; exige `^\d{11}$`, senão `INVALID_CNH` ("A CNH deve ter 11 dígitos").

### `Driver`

- Props: `id`, `userId`, `fleetId`, `name`, `email`, `status` (PENDING/ACTIVE), `cnhNumber`, `cnhDue`
  (`YYYY-MM-DD`), `vehicleIds` (conjunto).
- `invite({ id, userId, fleetId, name, email, cnhNumber, cnhDue, vehicleIds })`: valida nome (1..100 após
  trim), e-mail (regras da 002), CNH e data; sem duplicados em `vehicleIds`.
- `update({ name?, cnhNumber?, cnhDue?, vehicleIds? })`: valida tudo antes de mudar (atômico).
- `cnhState(now)`: `dueStatus(cnhDue, localDate(now))`.
- `canResendInvite`: `status === 'PENDING'`, senão `DRIVER_ALREADY_ACTIVE` (409).

### `dueStatus(dueDate, today)`

- `OVERDUE` se dias < 0, `DUE_SOON` se 0..30, `OK` acima; `days` = dias até o vencimento.

## Erros novos

| Código                  | HTTP | Mensagem                                                  |
| ----------------------- | ---- | --------------------------------------------------------- |
| `INVALID_CNH`           | 400  | A CNH deve ter 11 dígitos                                 |
| `INVALID_CNH_DUE`       | 400  | Validade da CNH inválida                                  |
| `EMAIL_TAKEN`           | 409  | Já existe uma conta com este e-mail                       |
| `CNH_TAKEN`             | 409  | Já existe um motorista com esta CNH na sua frota          |
| `DRIVER_NOT_FOUND`      | 404  | Motorista não encontrado                                  |
| `DRIVER_ALREADY_ACTIVE` | 409  | Este motorista já aceitou o convite                       |
| `SESSION_ENDED`         | 401  | Sessão expirada. Entre de novo.                           |
| `INVALID_TOKEN` (002)   | 400  | Link inválido ou expirado. Peça um novo ao dono da frota. |

`INVALID_TOKEN` do convite usa mensagem própria (`invalidInvite`), com o mesmo código.
