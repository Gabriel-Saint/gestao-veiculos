# Rotas da API

Referência rápida. Os contratos completos ficam em [specs/](../specs/).

## Rotas da API

| Método | Rota                 | Descrição                                                   |
| ------ | -------------------- | ----------------------------------------------------------- |
| GET    | `/api/health`        | 200 com o banco no ar, 503 sem ele                          |
| POST   | `/api/dev/test-mail` | E-mail de teste; só existe com `NODE_ENV=development` (404) |

### Autenticação (`/api/auth`)

| Método | Rota                  | Acesso  | Resposta                                                  |
| ------ | --------------------- | ------- | --------------------------------------------------------- |
| POST   | `register`            | público | 202, sempre a mesma mensagem; envia "Confirme seu e-mail" |
| POST   | `confirm-email`       | público | 200; token do link, válido por 24 h e de uso único        |
| POST   | `resend-confirmation` | público | 202, sempre a mesma mensagem                              |
| POST   | `login`               | público | 200 `{ accessToken, expiresIn, user }` + cookie `rt`      |
| POST   | `refresh`             | cookie  | 200, nova sessão e novo cookie (rotação)                  |
| POST   | `logout`              | cookie  | 204, encerra a sessão do cookie                           |
| POST   | `forgot-password`     | público | 202 "Se o e-mail existir, enviamos um link" (30 min)      |
| POST   | `reset-password`      | público | 200; troca a senha e encerra todas as sessões             |
| GET    | `me`                  | logado  | 200, usuário e frota                                      |
| POST   | `change-password`     | logado  | 204; mantém a sessão atual e encerra as outras            |
| POST   | `invite-info`         | público | 200 `{ name, fleetName }` do convite, sem consumir o link |
| POST   | `accept-invite`       | público | 200 igual ao `login`; define a senha do motorista         |

Toda rota fora de `/api/auth`, `/api/health` e `/api/dev` exige `Authorization: Bearer <accessToken>`.
O access token dura `JWT_ACCESS_TTL` segundos (15 min) e o cookie httpOnly `rt`, `JWT_REFRESH_DAYS` dias.

### Veículos (`/api/vehicles`)

| Método | Rota                    | Resposta                                                        |
| ------ | ----------------------- | --------------------------------------------------------------- |
| GET    | `/`                     | 200, veículos da frota com situação dos vencimentos             |
| POST   | `/`                     | 201; 409 `PLATE_TAKEN` se a placa já existe na frota            |
| GET    | `:id`                   | 200, detalhe com as 50 leituras mais recentes                   |
| PATCH  | `:id`                   | 200; placa, modelo, ano e vencimentos (hodômetro não muda aqui) |
| DELETE | `:id`                   | 204; apaga também o histórico                                   |
| POST   | `:id/odometer`          | 201; 422 `KM_NOT_INCREASING` se não for maior que a atual       |
| GET    | `:id/odometer?beforeKm` | 200, próxima página do histórico (`limit` 1–100, padrão 50)     |

Veículo de outra frota, ou id inválido, responde 404 `VEHICLE_NOT_FOUND`. O motorista só lista, vê e
registra leitura nos veículos atribuídos a ele (os outros respondem 404); criar, editar e excluir dão 403.
O dono vê `drivers` no detalhe. Motorista removido com token ainda válido recebe 401 `SESSION_ENDED`.

### Motoristas (`/api/drivers`, só o dono da frota)

| Método | Rota         | Resposta                                                                          |
| ------ | ------------ | --------------------------------------------------------------------------------- |
| GET    | `/`          | 200, motoristas com situação, CNH (estado da validade) e veículos                 |
| POST   | `/`          | 201; convida e envia "Convite de motorista" (72 h); 409 `EMAIL_TAKEN`/`CNH_TAKEN` |
| GET    | `:id`        | 200; 404 `DRIVER_NOT_FOUND`                                                       |
| PATCH  | `:id`        | 200; nome, CNH e `vehicleIds` (conjunto inteiro); e-mail não muda                 |
| DELETE | `:id`        | 204; apaga a conta, as atribuições e as sessões; leituras ficam sem autor         |
| POST   | `:id/invite` | 202; novo link (o anterior para de valer); 409 `DRIVER_ALREADY_ACTIVE`            |

### Manutenção (só o dono da frota)

| Método | Rota                                  | Resposta                                                                          |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------- |
| GET    | `/api/vehicles/:id/maintenance-plans` | 200, planos com próxima, km restantes e situação, do mais urgente para o menos    |
| POST   | `/api/vehicles/:id/maintenance-plans` | 201; `{ type, intervalKm, lastDoneKm, lastDoneAt? }`; 409 `PLAN_TYPE_TAKEN`       |
| PATCH  | `/api/maintenance-plans/:id`          | 200; `{ intervalKm }` (500 a 200.000)                                             |
| DELETE | `/api/maintenance-plans/:id`          | 204; 404 `PLAN_NOT_FOUND`                                                         |
| POST   | `/api/maintenance-plans/:id/done`     | 200; `{ km, date? }`, km entre a última execução e o atual; 400 `INVALID_DONE_KM` |

Tipos: `OIL_CHANGE` (troca de óleo), `TIRES` (pneus), `REVIEW` (revisão). A situação fica "próxima" quando
faltam 500 km ou menos e "atrasada" quando o hodômetro passa da próxima.

### Alertas

| Método | Rota                  | Resposta                                                                          |
| ------ | --------------------- | --------------------------------------------------------------------------------- |
| GET    | `/api/alerts`         | 200, alertas abertos da frota (só o dono), vencidos primeiro                      |
| POST   | `/api/dev/run-alerts` | 200 `{ fleets, emails, alerts }`; roda a verificação na hora (só desenvolvimento) |

A verificação roda sozinha todo dia às 7h (horário de Brasília). Para cada frota com dono ativo, manda um
"Resumo de alertas" com o que é novo: documentos e CNH a 30, 15 e 7 dias do vencimento e quando vencem;
manutenção quando fica próxima e quando atrasa. Cada marco é avisado uma vez; se o envio falhar, tenta de novo
no dia seguinte.
