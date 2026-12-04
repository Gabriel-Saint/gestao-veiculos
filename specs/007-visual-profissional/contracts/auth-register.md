# Contrato: `POST /api/auth/register`

Corpo: `{ name, email, password, fleetName? }` (`fleetName` novo e opcional).

| Caso                                  | Resposta                                        |
| ------------------------------------- | ----------------------------------------------- |
| Novo, com `fleetName`                 | 202; frota com esse nome                        |
| Novo, sem `fleetName`                 | 202; frota "Frota de {name}"                    |
| `fleetName` vazio ou > 100 caracteres | 400 `INVALID_FLEET_NAME`                        |
| E-mail já cadastrado                  | 202 igual (aviso só por e-mail; sem enumeração) |
