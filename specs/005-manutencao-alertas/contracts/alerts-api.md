# Contrato: alertas

## `GET /api/alerts` (só `OWNER`)

200 `AlertView[]`, do mais urgente para o menos:

```json
{
  "kind": "MAINTENANCE",
  "severity": "OVERDUE",
  "title": "Troca de óleo · ABC1D23",
  "detail": "atrasada há 100 km (próxima aos 50.000 km)",
  "link": "/veiculos/<vehicleId>"
}
```

| `kind`        | `title`           | `detail`                                                                            | `link`                    |
| ------------- | ----------------- | ----------------------------------------------------------------------------------- | ------------------------- |
| `DOCUMENT`    | `IPVA · ABC1D23`  | `venceu há 1 dia (03/12/2026)` / `vence em 10 dias (14/12/2026)` / `vence hoje (…)` | `/veiculos/<id>`          |
| `CNH`         | `CNH · Carlos`    | idem                                                                                | `/motoristas/<id>/editar` |
| `MAINTENANCE` | `Pneus · ABC1D23` | `faltam 400 km (próxima aos 50.000 km)` / `atrasada há …`                           | `/veiculos/<id>`          |

## `POST /api/dev/run-alerts` (público, só com `NODE_ENV=development`, senão 404)

200 `{ "fleets": 3, "emails": 1, "alerts": 2 }` — frotas verificadas, resumos enviados e avisos registrados.

## E-mail "Resumo de alertas"

- Para o dono ativo de cada frota com alertas novos; um por frota por verificação.
- Grupos "Documentos", "CNH" e "Manutenção", só os que têm itens; cada item: `title` — `detail`.
- Botão "Abrir painel" → `${APP_URL}/painel`. Versão texto com os mesmos itens.
