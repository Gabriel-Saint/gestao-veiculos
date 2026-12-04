# Gestão de Veículos

Sistema para quem cuida de uma frota pequena e não quer descobrir que o seguro venceu só depois que venceu.

O dono cadastra veículos e motoristas, registra a quilometragem e monta planos de manutenção. Todo dia às 7h o
sistema confere o que está para vencer e manda um resumo por e-mail. É um projeto de estudo e portfólio.

## O que dá para fazer

- Criar a conta da empresa, confirmar o e-mail e recuperar a senha.
- Cadastrar veículos com placa (antiga ou Mercosul), vencimentos de IPVA, licenciamento e seguro, e histórico de
  hodômetro.
- Convidar motoristas por e-mail. Cada um vê só os veículos que recebeu e registra a quilometragem.
- Planejar troca de óleo, pneus e revisão por quilometragem.
- Ver os alertas no painel e receber o resumo por e-mail, sem aviso repetido.

Cada empresa só enxerga os próprios dados.

## Com o que foi feito

| Parte  | Tecnologia                                                        |
| ------ | ----------------------------------------------------------------- |
| API    | NestJS 12 (ESM), arquitetura hexagonal, Prisma 7, PostgreSQL, Zod |
| Web    | Angular 22 standalone e zoneless, signals, Angular Material       |
| E-mail | Mailpit no desenvolvimento, Amazon SES no envio real              |
| Testes | Vitest: unitários, e2e da API e componentes do front              |

```
apps/api     contextos identity, fleet, alerts e mail (domain / application / infrastructure)
apps/web     telas, componentes e serviços
specs        uma pasta por funcionalidade
docs         plano, rotas da API, roteiros de teste e SES
infra        Mailpit e criação do banco
```

## Spec-Driven Development

Aqui a especificação vem antes do código, usando o [Spec Kit](https://github.github.com/spec-kit/). Cada
funcionalidade passa por especificação, plano, tarefas, análise de consistência e só então implementação. As
regras que nenhuma pode quebrar estão na [constituição](.specify/memory/constitution.md).

| Spec                                         | Assunto                          |
| -------------------------------------------- | -------------------------------- |
| [001](specs/001-fundacao/spec.md)            | Base do monorepo, banco e e-mail |
| [002](specs/002-identidade/spec.md)          | Conta, login e senha             |
| [003](specs/003-veiculos/spec.md)            | Veículos e hodômetro             |
| [004](specs/004-motoristas/spec.md)          | Motoristas e convites            |
| [005](specs/005-manutencao-alertas/spec.md)  | Manutenção e alertas             |
| [006](specs/006-email-ses/spec.md)           | Envio real pelo SES              |
| [007](specs/007-visual-profissional/spec.md) | Novo visual                      |

O ponto de partida foi o [plano do projeto](docs/plano-do-projeto.md).

## Rodando na sua máquina

Precisa de Node.js 22 ou mais novo, Git, Docker e um container PostgreSQL já criado.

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

## Mais documentação

- [Rotas da API](docs/api.md)
- [Roteiros de teste à mão](docs/testes-manuais.md)
- [Envio real pelo Amazon SES](docs/email-ses.md)
