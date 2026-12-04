# Data Model: Identidade

Todas as tabelas com `id uuid` (gerado pela aplicação), `created_at`, `updated_at`.

## users

| Coluna        | Tipo                       | Regras                                             |
| ------------- | -------------------------- | -------------------------------------------------- |
| name          | text                       | 1 a 100 caracteres, sem espaços nas pontas         |
| email         | text, **único**            | minúsculas, sem espaços nas pontas, formato válido |
| password_hash | text, nulo                 | argon2id; nulo só para motorista convidado (004)   |
| role          | enum `OWNER` \| `DRIVER`   | dono nasce `OWNER`                                 |
| status        | enum `PENDING` \| `ACTIVE` | nasce `PENDING`                                    |
| fleet_id      | uuid, nulo, FK → fleets    | preenchido na criação do dono (mesma transação)    |

Transições de `status`: `PENDING → ACTIVE` por confirmação de e-mail ou por redefinição de senha. Não volta.

## fleets

| Coluna   | Tipo                                  | Regras                    |
| -------- | ------------------------------------- | ------------------------- |
| name     | text                                  | "Frota de {nome do dono}" |
| owner_id | uuid, **único**, FK → users (cascade) | uma frota por dono        |

## auth_tokens

| Coluna     | Tipo                                                 | Regras                                                |
| ---------- | ---------------------------------------------------- | ----------------------------------------------------- |
| user_id    | uuid, FK → users (cascade)                           |                                                       |
| type       | enum `CONFIRM_EMAIL` \| `RESET_PASSWORD` \| `INVITE` | `INVITE` usado na 004                                 |
| token_hash | text, **único**                                      | `sha256(valor)` em hex; o valor puro só vai no e-mail |
| expires_at | timestamptz                                          | criação + 24 h (confirmação), 30 min (reset)          |
| used_at    | timestamptz, nulo                                    | preenchido ao usar ou ao ser substituído              |

Índice `(user_id, type)`. Utilizável ⇔ `used_at IS NULL AND expires_at > agora`.

## refresh_tokens (sessões)

| Coluna         | Tipo                       | Regras                                                       |
| -------------- | -------------------------- | ------------------------------------------------------------ |
| user_id        | uuid, FK → users (cascade) |                                                              |
| token_hash     | text                       | `sha256(segredo)`                                            |
| expires_at     | timestamptz                | criação + 7 dias                                             |
| revoked_at     | timestamptz, nulo          | logout, rotação ou troca de senha                            |
| replaced_by_id | uuid, nulo                 | preenchido só na rotação (tolerância de 10 s para duas abas) |

Ativa ⇔ `revoked_at IS NULL AND expires_at > agora`.

## Domínio (sem framework)

- `Email.create(raw)` → normaliza e valida; erro `INVALID_EMAIL`.
- `PasswordPolicy.check(senha)` → `WEAK_PASSWORD` com o motivo.
- `User.registerOwner({ id, name, email, passwordHash, fleetId })`, `activate()`, `changePassword(hash)`,
  `isActive`.
- `AuthToken.issue({ type, ttl, now })`, `isUsable(now)`, `use(now)` (erro `INVALID_TOKEN` se não utilizável).
- `Session.start(...)`, `isActive(now)`, `rotate(newId, now)`, `revoke(now)`,
  `canBeReplayed(now)` (rotacionada há < 10 s).
