# Gestão de Veículos

Gestor de frota pequeno, feito para estudo e portfólio. O dono cadastra veículos e motoristas, e o sistema
avisa por e-mail sobre documentos vencendo e manutenções próximas. Tudo roda na máquina local.

- **API**: NestJS 12 (ESM) em arquitetura hexagonal, Prisma, PostgreSQL — `apps/api`
- **Web**: Angular 22 zoneless + Angular Material — `apps/web`
- **E-mail**: Mailpit no desenvolvimento; Amazon SES quando o envio real for ligado
- **Método**: Spec-Driven Development com [Spec Kit](https://github.github.com/spec-kit/). Constituição em
  [.specify/memory/constitution.md](.specify/memory/constitution.md), specs em [specs/](specs/) e plano geral
  em [docs/plano-do-projeto.md](docs/plano-do-projeto.md)

## Pré-requisitos

- Node.js 22+ e Git
- Docker Desktop rodando
- Um container PostgreSQL já existente (`docker ps --filter ancestor=postgres`)

## Do zero até o primeiro e-mail

```bash
# 1. Dependências (também ativa os hooks de commit e gera o client do Prisma)
npm install

# 2. Usuário e bancos do projeto dentro do Postgres que já existe
#    (pode rodar de novo sem problema; o 2º argumento é o superusuário, padrão "postgres")
./infra/setup-db.sh <nome-do-container-postgres> [superusuario]

# 3. Mailpit (único container novo): SMTP em 1025, painel em http://localhost:8025
npm run mailpit

# 4. Configuração local
cp apps/api/.env.example apps/api/.env

# 5. API (http://localhost:3000) e front (http://localhost:4200) juntos
npm run dev
```

Em outro terminal, dispare o e-mail de teste:

```bash
curl -X POST http://localhost:3000/api/dev/test-mail \
  -H "Content-Type: application/json" -d '{"to":"eu@exemplo.com"}'
```

Abra http://localhost:8025: o "E-mail de teste" aparece na caixa do Mailpit. Nada sai da máquina.

O front em http://localhost:4200 mostra **API: ok · banco: up** quando tudo está no ar.

## Scripts

| Comando                      | O que faz                                                           |
| ---------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                | API e front juntos (`dev:api` e `dev:web` sobem só um)              |
| `npm run mailpit`            | Sobe o Mailpit via `infra/docker-compose.yml`                       |
| `npm test`                   | Regras de commit + testes unitários e e2e da API + testes do front  |
| `npm run test:e2e:db -w api` | Integração contra o banco `gestao_veiculos_test` (exige o Postgres) |
| `npm run build`              | Build de produção dos dois apps                                     |

Para o `test:e2e:db`, crie `apps/api/.env.test` a partir de `apps/api/.env.test.example`. O script recusa
qualquer banco que não termine em `_test`.

## Rotas da API

| Método | Rota                 | Descrição                                                   |
| ------ | -------------------- | ----------------------------------------------------------- |
| GET    | `/api/health`        | 200 com o banco no ar, 503 sem ele                          |
| POST   | `/api/dev/test-mail` | E-mail de teste; só existe com `NODE_ENV=development` (404) |

## Commits

Conventional Commits em português, verificados pelo commitlint no hook `commit-msg`:

```
tipo(escopo): descrição no imperativo
```

Escopos: `api`, `web`, `identity`, `fleet`, `alerts`, `mail`, `db`, `specs`. Primeira linha com até 72
caracteres, sem ponto final. Commits com `Co-Authored-By` são recusados. O `pre-commit` formata só os arquivos
alterados. Regras completas em
[specs/001-fundacao/contracts/commit-message.md](specs/001-fundacao/contracts/commit-message.md).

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
