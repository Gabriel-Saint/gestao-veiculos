# Data Model: Visual profissional

Sem mudança de schema.

## `Fleet` (identity)

- `forOwner(id, owner, name?)`: `name` ausente → `Frota de {owner.name}`; presente → `trim`, 1–100 caracteres,
  senão `INVALID_FLEET_NAME` (400, "Informe o nome da empresa (até 100 caracteres)").
