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

# 4. Configuração local (troque o JWT_SECRET por um valor longo e aleatório)
cp apps/api/.env.example apps/api/.env

# 5. Tabelas do banco (migrations do Prisma)
npm run db:migrate

# 6. API (http://localhost:3000) e front (http://localhost:4200) juntos
npm run dev
```

Em outro terminal, dispare o e-mail de teste:

```bash
curl -X POST http://localhost:3000/api/dev/test-mail \
  -H "Content-Type: application/json" -d '{"to":"eu@exemplo.com"}'
```

Abra http://localhost:8025: o "E-mail de teste" aparece na caixa do Mailpit. Nada sai da máquina.

A tela http://localhost:4200/status mostra **API: ok · banco: up** quando tudo está no ar.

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

## Testar a identidade à mão

Com `npm run dev` e o Mailpit no ar:

1. Em http://localhost:4200/cadastro, crie uma conta. O e-mail "Confirme seu e-mail" chega em
   http://localhost:8025; abra o link e clique em **Confirmar e-mail**.
2. Entre em `/login`: o painel mostra "Olá, {nome}" e a frota. Recarregue a página: a sessão continua.
3. Em **Sair**, a sessão acaba; `/painel` volta a pedir login.
4. Em `/esqueci-senha`, peça o link. Abra "Redefinir senha" no Mailpit, defina a nova senha e entre com
   ela. Chega também "Sua senha foi alterada".
5. Logado, use o menu **Alterar senha**: outras abas/navegadores perdem a sessão, esta continua.

O mesmo fluxo de redefinição roda automático em `npm run test:e2e:db -w api`, que lê o link pela API do
Mailpit.

## Testar os veículos à mão

1. Logado como dono, abra **Veículos** → **Novo veículo**. Digite `abc1d23`: o campo mostra `ABC1D23`;
   `abc1234` vira `ABC-1234`. Salve com km inicial 45.000 e IPVA vencido ontem.
2. Na lista, o veículo aparece com "IPVA venceu há 1 dia" em vermelho; a busca acha por placa ou modelo.
3. No detalhe, registre 45.350: o histórico mostra a leitura com seu nome. Tente 45.000: o formulário barra.
4. Repita o cadastro com a mesma placa: "Já existe um veículo com esta placa na sua frota".
5. Crie outra conta (outra frota) e abra a URL do veículo: "Veículo não encontrado".
6. Exclua o veículo: pede confirmação e volta para a lista.

## Testar os motoristas à mão

1. Como dono, cadastre a Strada e o Gol. Em **Motoristas → Convidar motorista**, preencha Carlos, um
   e-mail de teste, CNH `123.456.789-01`, validade daqui a 10 dias, e marque só a Strada.
2. A lista mostra Carlos "Pendente", "CNH · vence em 10 dias" e a placa da Strada.
3. No Mailpit, abra "Convite de motorista": o link leva a `/aceitar-convite` com o nome de Carlos e da frota.
   Defina a senha: "Meus veículos" abre já conectado, só com a Strada.
4. Abra a Strada e registre uma leitura maior que a atual. Saia, entre como dono e abra a Strada: a leitura
   aparece com o autor "Carlos" e Carlos está em "Motoristas".
5. Como Carlos, `/veiculos` e `/motoristas` voltam para "Meus veículos"; a URL do Gol dá "Veículo não
   encontrado".
6. Como dono, remova Carlos: a leitura fica com "usuário removido" e Carlos perde o acesso.

O fluxo convite → aceite → leitura também roda automático em `npm run test:e2e:db -w api`.

## Testar manutenção e alertas à mão

1. Como dono, cadastre a Strada com km 49.600 e seguro daqui a 10 dias. No detalhe, em **Manutenção →
   Novo plano**, crie "Troca de óleo" a cada 10.000 km, última aos 40.000: aparece "faltam 400 km".
2. Registre uma leitura de 50.100: o plano passa a "atrasada há 100 km".
3. No painel, o cartão **Alertas** mostra o óleo atrasado e o seguro vencendo, com link para o veículo.
4. Rode `curl -X POST http://localhost:3000/api/dev/run-alerts`: chega no Mailpit um "Resumo de alertas"
   com os dois itens. Rode de novo: a resposta traz `emails: 0` e nada novo chega.
5. Em **Registrar execução**, informe 50.100: a próxima vira 60.100 e o alerta de óleo some do painel.

O passo 4 também roda automático em `npm run test:e2e:db -w api`.

## Ligar o envio real (Amazon SES)

Por padrão os e-mails vão só para o Mailpit. Para mandar de verdade pelo SES (região `us-east-2`):

1. **Domínio**: no console do SES (`us-east-2`), em _Identities_, verifique `gwcdigital.com.br` (registros DKIM
   no DNS). A conta precisa estar fora do sandbox para enviar a qualquer destinatário.
2. **Usuário IAM só para enviar**: crie um usuário sem acesso ao console, com esta política, e gere uma chave
   de acesso:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{ "Effect": "Allow", "Action": "ses:SendEmail", "Resource": "*" }]
   }
   ```

3. **`.env`** (`apps/api/.env`, ignorado pelo Git; nunca no `.env.example`):

   ```bash
   MAIL_DRIVER=ses
   MAIL_FROM=frota@gwcdigital.com.br
   AWS_REGION=us-east-2
   AWS_ACCESS_KEY_ID=<chave>
   AWS_SECRET_ACCESS_KEY=<segredo>
   ```

   Faltando a chave ou o segredo, a API não sobe e lista o que falta.

4. **Teste com o simulador** (não afeta a reputação da conta) e depois com o seu e-mail:

   ```bash
   for to in success bounce complaint; do
     curl -X POST http://localhost:3000/api/dev/test-mail \
       -H "Content-Type: application/json" -d "{\"to\":\"$to@simulator.amazonses.com\"}"
   done
   curl -X POST http://localhost:3000/api/dev/test-mail \
     -H "Content-Type: application/json" -d '{"to":"<seu-email>"}'
   ```

   O log da API mostra `Enviado "E-mail de teste" para …` em cada um.

5. **Pronto quando**: em http://localhost:4200/esqueci-senha, peça com o seu e-mail; "Redefinir senha" chega na
   caixa de entrada vindo de `frota@gwcdigital.com.br` e o link troca a senha.

Se o SES recusar (credencial errada, remetente fora do domínio), a tela responde normal, o sistema tenta mais uma
vez e o log mostra `Falha ao enviar "<assunto>" para <destinatário>: <motivo>`, sem a chave. O resumo de alertas
que falhou é enviado de novo na próxima verificação. Para voltar ao Mailpit, `MAIL_DRIVER=smtp`.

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
