# Contrato: API de motoristas

Erros no formato da 002: `{ statusCode, code, message }`. Ids de rota inválidos respondem como inexistentes.

## `/api/drivers` (só `OWNER`; motorista → 403 `FORBIDDEN_ROLE`)

### `DriverView`

```json
{
  "id": "uuid",
  "name": "Carlos",
  "email": "carlos@exemplo.com",
  "status": "PENDING",
  "cnh": { "number": "12345678901", "dueDate": "2028-05-10", "status": "OK", "days": 523 },
  "vehicles": [
    { "id": "uuid", "plate": "ABC1D23", "plateDisplay": "ABC1D23", "model": "Fiat Strada" }
  ]
}
```

| Método | Rota         | Corpo                                                     | Resposta                                                                      |
| ------ | ------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| GET    | `/`          | —                                                         | 200 `DriverView[]` ordenado por nome                                          |
| POST   | `/`          | `{ name, email, cnhNumber, cnhDue, vehicleIds?: uuid[] }` | 201 `DriverView`; 409 `EMAIL_TAKEN`/`CNH_TAKEN`; 404 `VEHICLE_NOT_FOUND`      |
| GET    | `:id`        | —                                                         | 200 `DriverView`; 404 `DRIVER_NOT_FOUND`                                      |
| PATCH  | `:id`        | `{ name?, cnhNumber?, cnhDue?, vehicleIds? }` (strict)    | 200 `DriverView`; 409 `CNH_TAKEN`; 404 `DRIVER_NOT_FOUND`/`VEHICLE_NOT_FOUND` |
| DELETE | `:id`        | —                                                         | 204; 404 `DRIVER_NOT_FOUND`                                                   |
| POST   | `:id/invite` | —                                                         | 202; 409 `DRIVER_ALREADY_ACTIVE`; 404 `DRIVER_NOT_FOUND`                      |

- `email` não aparece no `PATCH` (strict recusa com 400).
- `cnhDue` em `YYYY-MM-DD`; `cnhNumber` aceita pontos, hífens e espaços.
- Falha de envio do e-mail não muda a resposta do `POST /` nem do reenvio.

## `/api/auth` (públicas, novas)

| Método | Rota            | Corpo                 | Resposta                                                                                                     |
| ------ | --------------- | --------------------- | ------------------------------------------------------------------------------------------------------------ |
| POST   | `invite-info`   | `{ token }`           | 200 `{ name, fleetName }`; 400 `INVALID_TOKEN`                                                               |
| POST   | `accept-invite` | `{ token, password }` | 200 igual ao `login` (`{ accessToken, expiresIn, user }` + cookie `rt`); 400 `INVALID_TOKEN`/`WEAK_PASSWORD` |

`INVALID_TOKEN` aqui traz "Link inválido ou expirado. Peça um novo ao dono da frota."

## `/api/vehicles` (mudanças)

| Rota                        | Dono           | Motorista                                  |
| --------------------------- | -------------- | ------------------------------------------ |
| `GET /`                     | todos da frota | só os atribuídos                           |
| `GET :id`                   | + `drivers[]`  | só se atribuído (senão 404), sem `drivers` |
| `POST :id/odometer`         | sim            | só se atribuído; autor = motorista         |
| `GET :id/odometer`          | sim            | só se atribuído                            |
| `POST /`, `PATCH`, `DELETE` | sim            | 403 `FORBIDDEN_ROLE`                       |

Motorista removido com access token ainda válido: 401 `SESSION_ENDED` nas rotas de veículos.

## `/api/auth/me`

Sem mudança de formato; `user.role` diz o papel (`OWNER`/`DRIVER`), usado pelo front para a navegação.
