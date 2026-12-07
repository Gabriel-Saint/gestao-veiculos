# Gestão de Veículos

Aplicação web para gestão de pequenas frotas: veículos, motoristas, manutenção por quilometragem e alertas de
vencimento por e-mail.

## Funcionalidades

- Cadastro de empresa com confirmação de e-mail e recuperação de senha
- Veículos com placa (padrão antigo e Mercosul), vencimentos de documentos e histórico de hodômetro
- Convite de motoristas por e-mail, com acesso restrito aos veículos atribuídos
- Planos de manutenção por quilometragem (óleo, pneus e revisão)
- Painel de alertas e resumo diário por e-mail
- Isolamento de dados por frota

## Tecnologias

- **API:** NestJS 12, Prisma 7, PostgreSQL, Zod, arquitetura hexagonal
- **Web:** Angular 22 (standalone, zoneless, signals), Angular Material
- **E-mail:** Mailpit (desenvolvimento) e Amazon SES (produção)
- **Testes:** Vitest
- **Processo:** Spec-Driven Development com [Spec Kit](https://github.github.com/spec-kit/)

## Pré-requisitos

- Node.js 22 ou superior
- Docker

## Instalação

```bash
git clone https://github.com/Gabriel-Saint/gestao-veiculos.git
cd gestao-veiculos
npm install

npm run infra                              # sobe PostgreSQL e Mailpit
cp apps/api/.env.example apps/api/.env   # defina o JWT_SECRET
npm run db:migrate
```

Se a porta 5432 já estiver ocupada, use `POSTGRES_PORT=5433 npm run infra` e ajuste a `DATABASE_URL`.

## Execução

```bash
npm run dev
```

| Serviço | Endereço              |
| ------- | --------------------- |
| Web     | http://localhost:4200 |
| API     | http://localhost:3000 |
| Mailpit | http://localhost:8025 |

## Testes

```bash
npm test                      # unitários, e2e da API e front
npm run test:e2e:db -w api    # integração (requer apps/api/.env.test, PostgreSQL e Mailpit)
```

## Arquitetura

A API segue a arquitetura hexagonal, dividida em quatro módulos: `identity` (contas, autenticação e convites),
`fleet` (veículos, motoristas e manutenção), `alerts` (vencimentos e resumo diário) e `mail` (envio por SMTP ou SES).
Em cada módulo, `infrastructure` depende de `application`, que depende de `domain`; o acesso a banco e serviços
externos passa por interfaces (ports), o que permite testar os casos de uso com implementações em memória.

## Estrutura

```
apps/api    API (módulos identity, fleet, alerts e mail)
apps/web    Front-end
specs       Especificação, plano e tarefas de cada funcionalidade
docs        Documentação complementar
infra       Docker Compose (PostgreSQL e Mailpit)
```

## Documentação

- [Plano do projeto](docs/plano-do-projeto.md)
- [Constituição do projeto](.specify/memory/constitution.md) e [especificações](specs/)
- [Rotas da API](docs/api.md)
- [Envio de e-mail com Amazon SES](docs/email-ses.md)
- [Roteiros de teste manual](docs/testes-manuais.md)
- [Desenvolvimento: scripts, commits e problemas comuns](docs/desenvolvimento.md)
