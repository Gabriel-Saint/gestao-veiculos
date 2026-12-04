# Desenvolvimento

## Scripts

| Comando                      | O que faz                                                           |
| ---------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                | API e front juntos (`dev:api` e `dev:web` sobem só um)              |
| `npm run mailpit`            | Sobe o Mailpit via `infra/docker-compose.yml`                       |
| `npm run db:migrate`         | Aplica as migrations no banco `gestao_veiculos`                     |
| `npm test`                   | Regras de commit + testes unitários e e2e da API + testes do front  |
| `npm run test:e2e:db -w api` | Integração contra o banco `gestao_veiculos_test` (exige o Postgres) |
| `npm run build`              | Build de produção dos dois apps                                     |

Para o `test:e2e:db`, crie `apps/api/.env.test` a partir de `apps/api/.env.test.example`. O script recusa
qualquer banco que não termine em `_test`, aplica as migrations, esvazia as tabelas e precisa do Mailpit no ar.

## Commits

Conventional Commits em português, verificados pelo commitlint no hook `commit-msg`:

```
tipo(escopo): descrição no imperativo
```

Escopos: `api`, `web`, `identity`, `fleet`, `alerts`, `mail`, `db`, `specs`. Primeira linha com até 72
caracteres, sem ponto final. Commits com `Co-Authored-By` são recusados. O `pre-commit` formata só os arquivos
alterados. Regras completas em
[specs/001-fundacao/contracts/commit-message.md](../specs/001-fundacao/contracts/commit-message.md).

## Problemas comuns

**Porta 1025, 8025, 3000 ou 4200 ocupada.** Descubra o processo e encerre-o, ou pare o container antigo:

```powershell
netstat -ano | findstr :1025
taskkill /PID <pid> /F
docker ps --filter publish=1025
```

**A API não sobe e lista variáveis.** O `.env` está incompleto: compare com `apps/api/.env.example`.
O `JWT_SECRET` precisa ter pelo menos 16 caracteres.

**`/api/health` responde 503.** O Postgres não está acessível: confira se o container está rodando e se o
`setup-db.sh` foi executado.

**O e-mail não aparece no Mailpit.** Veja o log da API: falhas de envio aparecem como
`[Mail] Falha ao enviar ...` (a API continua de pé). Confira se o container `mailpit` está rodando.

**O superusuário do Postgres não é `postgres`.** Passe o nome como segundo argumento do `setup-db.sh`
(é o valor de `POSTGRES_USER` do container).
