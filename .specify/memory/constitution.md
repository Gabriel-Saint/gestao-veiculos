<!--
Sync Impact Report
- Versão: 1.0.0 → 1.0.1 (PATCH: esclarecimentos no fluxo de desenvolvimento)
- Modificado: "Fluxo de desenvolvimento" — escopo `specs` incluído; branches no padrão do Spec Kit
- Princípios definidos:
  I. Backend hexagonal
  II. Frontend Angular moderno
  III. Dados isolados por frota
  IV. E-mail só pela porta MailSender
  V. Testes de domínio obrigatórios (NÃO NEGOCIÁVEL)
  VI. Segurança de contas
  VII. Simplicidade e execução local
- Seções adicionadas: Stack e restrições técnicas; Fluxo de desenvolvimento
- Seções removidas: nenhuma
- Templates: plan/spec/tasks leem esta constituição em tempo de execução; nenhum ajuste necessário
- TODOs pendentes: nenhum
-->
# Gestão de Veículos Constitution

## Core Principles

### I. Backend hexagonal

- O backend NestJS MUST seguir arquitetura hexagonal, organizado por módulo
  (`identity`, `fleet`, `alerts`, `mail`), cada um com `domain/`, `application/` e `infrastructure/`.
- Regra de dependência: `infrastructure` → `application` → `domain`. Nunca o contrário.
- `domain/` e `application/` MUST NOT importar `@nestjs/*`, Prisma, Nodemailer, AWS SDK
  ou qualquer biblioteca de infraestrutura.
- Toda dependência externa (banco, e-mail, hash, geração de tokens, relógio) MUST ser
  uma porta (interface) em `application/ports`, implementada por adaptador em `infrastructure/`.
- O Nest só liga portas a adaptadores por injeção de dependência.

**Por quê**: o domínio fica testável sem banco nem framework, e trocar Mailpit por SES ou
Prisma por outro ORM muda só um adaptador.

### II. Frontend Angular moderno

- Angular 22 standalone, zoneless, sem NgModules e sem zone.js.
- Estado com `signal`/`computed`/`linkedSignal`; leitura da API com `resource`/`httpResource`
  ou services; control flow nativo (`@if`, `@for`, `@defer`).
- `input()`/`output()`/`model()` no lugar de decorators; `inject()` no lugar de construtor;
  `ChangeDetectionStrategy.OnPush` em todo componente.
- Pastas por tipo de arquivo: `pages`, `components`, `services`, `models`, `guards`,
  `interceptors`, `pipes`, `validators`, `layouts`. Páginas com lazy loading.
- UI MUST usar só Angular Material (Material 3, tema próprio via `mat.theme`).

**Por quê**: o projeto é de estudo e portfólio das APIs modernas do Angular.

### III. Dados isolados por frota

- Todo registro que pertence a uma frota MUST carregar `fleet_id`.
- A frota do usuário MUST vir do token de acesso, nunca do corpo, da query ou da rota.
- Acesso a recurso de outra frota MUST responder como inexistente (404).
- Motorista só enxerga e altera os veículos atribuídos a ele.

**Por quê**: um dono nunca pode ver dados de outro.

### IV. E-mail só pela porta MailSender

- Todo envio MUST passar pela porta `MailSender`.
- Desenvolvimento usa Mailpit (SMTP 1025); Amazon SES (us-east-2) só com `MAIL_DRIVER=ses`.
- Falha de envio MUST NOT derrubar o caso de uso: vira log (e, opcionalmente, nova tentativa).
- Casos de uso montam só os dados do e-mail; o adaptador não conhece regra de negócio.
- E-mails são disparados por regras do sistema, nunca por um botão "enviar e-mail".

**Por quê**: nada sai da máquina por engano, e a troca de provedor não toca no domínio.

### V. Testes de domínio obrigatórios (NÃO NEGOCIÁVEL)

- Toda regra de negócio MUST ter teste unitário de domínio ou de caso de uso, com repositórios
  em memória, `FakeMailSender` e `FixedClock`.
- Regras que dependem de data MUST usar a porta `Clock`, nunca `new Date()` direto no domínio.
- A API MUST ter testes Supertest contra o banco `gestao_veiculos_test`, separado do de desenvolvimento.

**Por quê**: "vence em 7 dias" tem que ser testável sem esperar 7 dias.

### VI. Segurança de contas

- Senhas com argon2.
- Tokens enviados por e-mail: aleatórios, de uso único, com validade, guardados só como hash.
- Login e "esqueci a senha" MUST NOT revelar se o e-mail existe.
- Sessão: JWT de acesso curto + refresh token em cookie httpOnly; troca de senha revoga
  todos os refresh tokens e envia e-mail de aviso.
- Segredos só no `.env`, fora do Git.

### VII. Simplicidade e execução local

- Tudo roda na máquina local: API e front com `npm run dev`, Postgres no container Docker
  já existente, Mailpit em container próprio. Nenhum outro serviço externo além do SES.
- Fora do MVP: consulta ao Detran, deploy do backend, app mobile, GPS, abastecimento.
- Nada de abstração ou dependência que nenhuma spec pediu (YAGNI).

## Stack e restrições técnicas

| Camada | Escolha |
| --- | --- |
| Monorepo | npm workspaces: `apps/api`, `apps/web` |
| Front | Angular 22 + Angular Material (M3) |
| Back | NestJS 12 (ESM), arquitetura hexagonal |
| Banco | PostgreSQL no container existente; bancos `gestao_veiculos` e `gestao_veiculos_test` |
| ORM | Prisma, só em `infrastructure/` |
| Auth | JWT curto + refresh em cookie httpOnly; argon2 |
| E-mail | Mailpit no dev; SES v2 (us-east-2) com `MAIL_DRIVER=ses` |
| Agendamento | `@nestjs/schedule` |
| Validação | Zod via Standard Schema do Nest 12; erros 400 consistentes |
| Testes | Vitest no domínio, Supertest na API |

- API REST sob `/api`; toda rota fora de `/auth` exige JWT.
- Rotas `/dev/*` só existem com `NODE_ENV=development`.
- Todas as tabelas com `id uuid`, `created_at`, `updated_at`.

## Fluxo de desenvolvimento

- Spec-Driven Development com Spec Kit: nenhuma etapa vira código antes de ter `spec.md`,
  `plan.md` e `tasks.md` revisados pelo dono do projeto.
- Ciclo por feature em `specs/NNN-nome/`: specify → clarify → plan → tasks → analyze → implement.
- Features em ordem: `001-fundacao`, `002-identidade`, `003-veiculos`, `004-motoristas`,
  `005-manutencao-alertas`, `006-email-ses`. Cada uma termina com algo rodando de ponta a ponta.
- Conventional Commits em português, `tipo(escopo): descrição` no imperativo, até 72 caracteres,
  sem ponto final; escopos `api`, `web`, `identity`, `fleet`, `alerts`, `mail`, `db`, `specs`.
- Commits MUST NOT ter `Co-Authored-By` nem outro trailer de coautoria (commitlint recusa).
- Um commit por tarefa ou mudança lógica; migration no mesmo commit da mudança de schema.
- Uma branch por feature no padrão do Spec Kit (`NNN-nome`); `feat/...` e `fix/...` só para mudanças
  fora de uma spec; `main` sempre rodando.

## Governance

- Esta constituição prevalece sobre qualquer outra prática do projeto; `/speckit-plan` e
  `/speckit-analyze` MUST checar cada plano contra ela.
- Violação só é aceita se justificada na seção "Complexity Tracking" do `plan.md`.
- Emendas: editar este arquivo via `/speckit-constitution`, com versão semântica
  (MAJOR remove/redefine princípio; MINOR adiciona princípio ou seção; PATCH esclarece texto)
  e revisão das specs abertas.
- Fonte de contexto: `docs/plano-do-projeto.md`.

**Version**: 1.0.1 | **Ratified**: 2026-12-04 | **Last Amended**: 2026-12-04
