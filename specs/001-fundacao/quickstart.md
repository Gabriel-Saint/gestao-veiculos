# Quickstart: validar a Fundação

## Pré-requisitos

- Node 22+, Git, Docker Desktop rodando
- Container Postgres já existente (`docker ps --filter ancestor=postgres`)

## 1. Instalar e preparar

```bash
npm install                                   # instala os dois apps e ativa o husky
./infra/setup-db.sh <container-postgres>      # ou: ./infra/setup-db.sh <container> <superusuario>
./infra/setup-db.sh <container-postgres>      # 2ª vez: termina sem erro (SC-004)
npm run mailpit                               # sobe o Mailpit
cp apps/api/.env.example apps/api/.env
```

## 2. Subir tudo (US2)

```bash
npm run dev
```

- `http://localhost:4200` abre com o tema do projeto e mostra "API: ok · banco: up".
- `curl http://localhost:3000/api/health` → `200 {"status":"ok","database":"up"}`.
- Apagar `JWT_SECRET` do `.env` e reiniciar a API → ela não sobe e cita `JWT_SECRET`.

## 3. E-mail de teste (US1, critério de pronto)

```bash
curl -i -X POST http://localhost:3000/api/dev/test-mail \
  -H 'Content-Type: application/json' -d '{"to":"eu@exemplo.com"}'
```

- Resposta `202`; em `http://localhost:8025` aparece "E-mail de teste" para `eu@exemplo.com` em até 5 s.
- `-d '{"to":"invalido"}'` → `400`.
- `docker stop mailpit` e repetir → `202`, log `Falha ao enviar...`, API continua de pé. Depois `docker start mailpit`.
- Com `NODE_ENV=production` → `404`.

## 4. Commits (US3)

```bash
git commit --allow-empty -m "adicionei coisas"                        # recusado
git commit --allow-empty -m "chore: testa commitlint"                 # aceito
git commit --allow-empty -m "chore: testa" -m "Co-Authored-By: X <x@x.com>"  # recusado
```

Ver a tabela completa em [contracts/commit-message.md](./contracts/commit-message.md).

## 5. Testes automáticos (SC-006)

```bash
npm test -w api            # unitários: sem banco e sem Mailpit
npm run test:e2e -w api    # rotas com FakeMailSender e Prisma simulado
npm test -w web -- --watch=false
npm run test:e2e:db -w api # integração: exige o Postgres no ar e apps/api/.env.test
```

## Validação

_Preencher no T044: data, resultado de cada seção e tempo até o e-mail aparecer (SC-001)._
