# Contrato HTTP — 001

Prefixo global: `/api`. Corpo e respostas em JSON.

## GET /api/health

Público.

| Situação          | Status | Corpo                                          |
| ----------------- | ------ | ---------------------------------------------- |
| Banco acessível   | 200    | `{ "status": "ok", "database": "up" }`         |
| Banco inacessível | 503    | `{ "status": "degraded", "database": "down" }` |

## POST /api/dev/test-mail

Público, só com `NODE_ENV=development`.

Request (corpo opcional):

```json
{ "to": "dev@exemplo.com" }
```

- `to`: e-mail válido; ausente → `dev@localhost`.

| Situação                             | Status | Corpo                                                                   |
| ------------------------------------ | ------ | ----------------------------------------------------------------------- |
| Enviado (ou falha registrada em log) | 202    | `{ "sent": true, "to": "dev@exemplo.com" }`                             |
| `to` inválido                        | 400    | `{ "statusCode": 400, "message": ["to: ..."], "error": "Bad Request" }` |
| `NODE_ENV` ≠ development             | 404    | `{ "statusCode": 404, "message": "Not Found" }`                         |

A mensagem enviada tem assunto "E-mail de teste", remetente `MAIL_FROM`, HTML e texto.

## Erros de domínio (padrão para as próximas features)

`DomainError` → `{ "statusCode": <status>, "code": "<CODIGO>", "message": "<texto>" }`, com
`validation` → 400, `unauthorized` → 401, `forbidden` → 403, `not_found` → 404, `conflict` → 409 e
`unprocessable` → 422.
