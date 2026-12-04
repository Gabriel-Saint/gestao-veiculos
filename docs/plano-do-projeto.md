# Gestão de Veículos — Plano do projeto

Dec 3, 2026 · @Gabriel

## Visão geral

Um gestor de frota pequeno, feito para estudo e portfólio: o dono cadastra veículos e motoristas, e o sistema avisa por e-mail sobre documentos vencendo e manutenções próximas. Roda inteiro na máquina local; o único serviço externo é o Amazon SES (us-east-2), usado só quando o envio real for ligado.

**Dentro do MVP**

- Cadastro e login do dono da frota, com confirmação de e-mail e recuperação de senha
- Convite de motorista por e-mail
- CRUD de veículos, motoristas e planos de manutenção por km
- Atualização de hodômetro
- Job diário que manda um e-mail consolidado de alertas ao dono

**Fora do MVP**

- Consulta de multas no Detran (exige API paga de terceiros)
- Deploy do backend: ele roda só local; o front pode ir para a Vercel apontando para uma API local ou ficar local também
- App mobile, rastreamento GPS, abastecimento

## Stack e decisões técnicas

Monorepo com dois apps usando o Postgres do container Docker que já existe, mais um container do Mailpit; versões atuais em dez/2026: Angular 22 e NestJS 12 ([release do NestJS 12](https://infoq.com/news/2026/10/nestjs-12-observability)).

| Camada        | Escolha                                                         | Por quê                                                                                                         |
| ------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Front         | Angular 22, standalone, signals, zoneless, control flow nativo  | Stack principal, prática de APIs modernas                                                                       |
| UI            | Angular Material (Material 3), com tema próprio via `mat.theme` | Componentes oficiais do Angular: mat-table com paginação e ordenação, form fields, datepicker, dialog, snackbar |
| Back          | NestJS 12, arquitetura hexagonal                                | Domínio isolado de framework e banco                                                                            |
| Banco         | PostgreSQL no container Docker que já existe                    | Já usado no dia a dia                                                                                           |
| ORM           | Prisma ou TypeORM, só na camada de infraestrutura               | Trocável sem tocar no domínio                                                                                   |
| Auth          | JWT de acesso curto + refresh token em cookie httpOnly          | Padrão de mercado, sem serviço externo                                                                          |
| Senhas        | argon2                                                          | Hash recomendado hoje                                                                                           |
| E-mail (dev)  | Mailpit em Docker, SMTP 1025, painel 8025                       | Captura tudo sem enviar                                                                                         |
| E-mail (real) | Amazon SES via `@aws-sdk/client-sesv2`, us-east-2               | Conta já fora do sandbox                                                                                        |
| Agendamento   | `@nestjs/schedule` (cron)                                       | Job diário de alertas                                                                                           |
| Validação     | DTOs com class-validator ou Zod (Standard Schema no Nest 12)    | Erros 400 consistentes                                                                                          |
| Testes        | Jest/Vitest no domínio, Supertest na API                        | Domínio testável sem banco                                                                                      |

## Funcionalidades e regras de negócio

Dois papéis: **dono** (cria a conta e a frota, vê tudo) e **motorista** (entra por convite, vê só os veículos atribuídos e atualiza o hodômetro).

**Autenticação**

- Cadastro com nome, e-mail e senha; a conta nasce `PENDENTE` e só ativa depois do link de confirmação
- Login só para conta ativa; resposta igual para "e-mail não existe" e "senha errada"
- Esqueci a senha: sempre responde "se o e-mail existir, enviamos um link"; token aleatório de uso único, válido por 30 minutos, guardado só como hash
- Troca de senha invalida os refresh tokens antigos e dispara e-mail de aviso

**Frota**

- Cada veículo pertence a uma frota (do dono); placa única por frota, no formato Mercosul ou antigo
- Vencimentos por veículo: licenciamento, IPVA, seguro
- Motorista tem validade da CNH; pode ser atribuído a um ou mais veículos
- Hodômetro só pode aumentar; cada leitura gera um registro com data e autor

**Manutenção por km**

- Um plano = tipo (troca de óleo, pneus, revisão) + intervalo em km + km da última execução
- Próxima execução = última + intervalo; alerta quando faltam 500 km ou menos, ou quando passou
- Registrar execução atualiza o km da última e zera o alerta

**Alertas**

- Job diário às 7h verifica, por frota: documentos vencendo em 30, 15 ou 7 dias, vencidos, CNH vencendo, manutenção próxima ou atrasada
- Um e-mail consolidado por dono, só se houver algo novo
- Cada aviso enviado fica registrado (tipo, alvo, marco) para não repetir o mesmo aviso no dia seguinte

## Modelo de dados

Dez tabelas no Postgres, todas com `id uuid`, `created_at` e `updated_at`; tudo que é da frota leva `fleet_id` para isolar um dono do outro.

| Tabela             | Campos principais                                                                            | Observações                                          |
| ------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| users              | name, email (único), password\_hash, role (OWNER/DRIVER), status (PENDING/ACTIVE), fleet\_id | Dono e motorista na mesma tabela                     |
| fleets             | name, owner\_id                                                                              | Uma frota por dono no MVP                            |
| auth\_tokens       | user\_id, type (CONFIRM\_EMAIL/RESET\_PASSWORD/INVITE), token\_hash, expires\_at, used\_at   | Token puro só vai no e-mail                          |
| refresh\_tokens    | user\_id, token\_hash, expires\_at, revoked\_at                                              | Revogados na troca de senha                          |
| vehicles           | fleet\_id, plate, model, year, current\_km, licensing\_due, ipva\_due, insurance\_due        | Unique (fleet\_id, plate)                            |
| drivers            | user\_id, fleet\_id, cnh\_number, cnh\_due                                                   | Perfil do motorista                                  |
| vehicle\_drivers   | vehicle\_id, driver\_id                                                                      | Atribuição N:N                                       |
| odometer\_readings | vehicle\_id, km, read\_by, read\_at                                                          | Histórico do hodômetro                               |
| maintenance\_plans | vehicle\_id, type, interval\_km, last\_done\_km, last\_done\_at                              | Próxima = last\_done\_km + interval\_km              |
| alert\_logs        | fleet\_id, kind, target\_id, milestone, sent\_at                                             | Unique (kind, target\_id, milestone) evita repetição |

## Backend NestJS em arquitetura hexagonal

O domínio não importa NestJS, Prisma nem AWS: ele declara portas (interfaces), e os adaptadores de fora implementam essas portas. O Nest só entra para ligar tudo com injeção de dependência.

&#91;embedded content: arquitetura hexagonal · entrada, núcleo, saída\]

Trocar Mailpit por SES, ou Prisma por outro ORM, muda só um adaptador da direita; o domínio não percebe.

**Regra de dependência:** `infrastructure` → `application` → `domain`. Nunca o contrário.

- **domain**: entidades (`Vehicle`, `Driver`, `MaintenancePlan`), value objects (`Plate`, `Email`, `Km`), regras puras (`MaintenancePlan.isDue(currentKm)`), erros de domínio
- **application**: casos de uso (`RegisterOwner`, `RequestPasswordReset`, `UpdateOdometer`, `RunDailyAlerts`) e as portas de saída que eles precisam
- **infrastructure**: adaptadores de entrada (controllers HTTP, job cron) e de saída (repositórios Prisma, `SesMailer`, `MailpitMailer`, `Argon2Hasher`, `SystemClock`)

**Portas de saída principais**

| Porta                                                          | Adaptadores                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `VehicleRepository`, `UserRepository`, `AlertLogRepository`... | Prisma (prod/dev), em memória (testes)                                 |
| `MailSender`                                                   | `SesMailSender`, `SmtpMailSender` (Mailpit), `FakeMailSender` (testes) |
| `PasswordHasher`                                               | `Argon2Hasher`                                                         |
| `TokenGenerator`                                               | `CryptoTokenGenerator`                                                 |
| `Clock`                                                        | `SystemClock`, `FixedClock` (testes de vencimento)                     |

A porta `Clock` parece exagero, mas é ela que permite testar "vence em 7 dias" sem esperar 7 dias.

**Estrutura de pastas (por módulo)**

```
apps/api/src/
  shared/
    domain/            # Entity base, DomainError, Result
    infrastructure/    # PrismaService, config, filtros de erro
  modules/
    identity/          # auth, usuários, convites
      domain/
      application/
        use-cases/
        ports/         # UserRepository, MailSender, PasswordHasher...
      infrastructure/
        http/          # AuthController, DTOs, guards
        persistence/   # PrismaUserRepository
        identity.module.ts
    fleet/             # veículos, motoristas, hodômetro, manutenção
      domain/ application/ infrastructure/
    alerts/            # job diário, alert_logs
      domain/ application/ infrastructure/
    mail/              # adaptadores de MailSender + templates
      infrastructure/
        ses-mail-sender.ts
        smtp-mail-sender.ts
        templates/
```

O módulo Nest de cada contexto escolhe o adaptador por variável de ambiente, por exemplo `{ provide: MAIL_SENDER, useClass: env.MAIL_DRIVER === 'ses' ? SesMailSender : SmtpMailSender }`.

## Fluxos de e-mail

Cinco e-mails, todos disparados por uma regra do sistema, nenhum por botão. Todos passam pela porta `MailSender`.

| E-mail               | Gatilho                 | Para      | Conteúdo                            |
| -------------------- | ----------------------- | --------- | ----------------------------------- |
| Confirme seu e-mail  | Cadastro do dono        | Dono      | Link com token, 24 h                |
| Redefinir senha      | "Esqueci minha senha"   | Usuário   | Link com token, 30 min, uso único   |
| Senha alterada       | Troca ou reset de senha | Usuário   | Aviso de segurança, sem link        |
| Convite de motorista | Dono cadastra motorista | Motorista | Link para definir senha, 72 h       |
| Resumo de alertas    | Job diário, 7h          | Dono      | Tabela de vencimentos e manutenções |

**Porta e adaptadores**

```ts
export interface MailSender {
  send(msg: { to: string; subject: string; html: string; text: string }): Promise<void>;
}
```

- `SmtpMailSender` (Nodemailer → Mailpit em `localhost:1025`): padrão no desenvolvimento, nada sai da máquina
- `SesMailSender` (`SendEmailCommand` do SESv2, us-east-2): liga com `MAIL_DRIVER=ses`
- Remetente: endereço no domínio verificado no SES, por exemplo `frota@gwcdigital.com.br`
- Templates em HTML simples com versão texto; os casos de uso montam só os dados, o adaptador não sabe de regra

**Cuidados com o SES em produção**

- Nos testes com envio real, use só e-mails seus ou o simulador (`success@`, `bounce@`, `complaint@simulator.amazonses.com`)
- Usuário IAM só com `ses:SendEmail`, chave no `.env`, fora do Git
- Envio do e-mail não pode derrubar o caso de uso: falha vira log e, se quiser, nova tentativa

## Frontend Angular moderno

Angular 22 sem NgModules e sem zone.js: componentes standalone, estado em signals, rotas com lazy loading por página.

**Padrões**

- `signal`, `computed` e `linkedSignal` para estado local; `resource`/`httpResource` para leitura da API
- Control flow nativo (`@if`, `@for`, `@defer`) e `input()`/`output()`/`model()` no lugar de decorators
- `inject()` em vez de construtor; `ChangeDetectionStrategy.OnPush` em tudo
- Interceptor funcional que anexa o access token e renova com o refresh em caso de 401
- Guards funcionais: `authGuard`, `roleGuard('OWNER')`
- Formulários reativos tipados (ou Signal Forms, se já estiver estável na versão que você usar)

**Estrutura**

Organização por tipo de arquivo, no modelo clássico: cada pasta guarda um tipo (páginas, componentes, services, models), não um domínio.

```
apps/web/src/app/
  pages/                 # telas ligadas a rotas (lazy loading)
    login/
    cadastro/
    confirmar-email/
    esqueci-senha/
    redefinir-senha/
    aceitar-convite/
    painel/
    veiculos/
      veiculos-lista/
      veiculo-form/
      veiculo-detalhe/
    motoristas/
      motoristas-lista/
      motorista-form/
  components/            # componentes reutilizáveis, sem rota
    header/
    sidebar/
    tabela/
    card-alerta/
    campo-placa/
    dialog-confirmacao/
  services/              # chamadas HTTP e estado compartilhado
    auth.service.ts
    veiculos.service.ts
    motoristas.service.ts
    manutencao.service.ts
    alertas.service.ts
  models/                # interfaces e tipos
    usuario.model.ts
    veiculo.model.ts
    motorista.model.ts
    plano-manutencao.model.ts
    alerta.model.ts
  guards/
    auth.guard.ts
    role.guard.ts
  interceptors/
    auth.interceptor.ts
    erro.interceptor.ts
  pipes/
    placa.pipe.ts
    km.pipe.ts
  validators/
    placa.validator.ts
    senha-forte.validator.ts
  layouts/
    layout-publico/      # telas de auth
    layout-logado/       # header + sidebar
  app.routes.ts
  app.config.ts
  app.ts
```

**Telas**

| Rota                                    | Tela                                  | Quem acessa                |
| --------------------------------------- | ------------------------------------- | -------------------------- |
| /login, /cadastro                       | Login e cadastro do dono              | Público                    |
| /confirmar-email?token=                 | Confirmação de conta                  | Público                    |
| /esqueci-senha, /redefinir-senha?token= | Recuperação de senha                  | Público                    |
| /convite?token=                         | Motorista define a senha              | Público                    |
| /painel                                 | Alertas abertos, totais da frota      | Dono                       |
| /veiculos, /veiculos/:id                | CRUD, hodômetro, planos de manutenção | Dono; motorista só os seus |
| /motoristas                             | CRUD e convite                        | Dono                       |

## API

REST sob `/api`; toda rota fora de `/auth` exige JWT, e a frota vem do token, nunca do corpo da requisição.

| Método             | Rota                            | Caso de uso                              | Papel                         |
| ------------------ | ------------------------------- | ---------------------------------------- | ----------------------------- |
| POST               | /auth/register                  | RegisterOwner                            | Público                       |
| POST               | /auth/confirm-email             | ConfirmEmail                             | Público                       |
| POST               | /auth/login                     | Login                                    | Público                       |
| POST               | /auth/refresh                   | RefreshSession                           | Público (cookie)              |
| POST               | /auth/logout                    | Logout                                   | Logado                        |
| POST               | /auth/forgot-password           | RequestPasswordReset                     | Público                       |
| POST               | /auth/reset-password            | ResetPassword                            | Público                       |
| POST               | /auth/accept-invite             | AcceptInvite                             | Público                       |
| GET, POST          | /vehicles                       | ListVehicles, CreateVehicle              | Dono; GET também motorista    |
| GET, PATCH, DELETE | /vehicles/:id                   | GetVehicle, UpdateVehicle, DeleteVehicle | Dono                          |
| POST               | /vehicles/:id/odometer          | UpdateOdometer                           | Dono ou motorista atribuído   |
| GET, POST          | /vehicles/:id/maintenance-plans | ListPlans, CreatePlan                    | Dono                          |
| POST               | /maintenance-plans/:id/done     | RegisterMaintenanceDone                  | Dono                          |
| GET, POST          | /drivers                        | ListDrivers, InviteDriver                | Dono                          |
| PATCH, DELETE      | /drivers/:id                    | UpdateDriver, RemoveDriver               | Dono                          |
| GET                | /alerts                         | ListOpenAlerts                           | Dono                          |
| POST               | /dev/run-alerts                 | RunDailyAlerts                           | Só com `NODE_ENV=development` |

A rota `/dev/run-alerts` executa o job na hora, para testar sem esperar as 7h.

## Ambiente local e testes

O banco fica no container Postgres que você já tem rodando: só é criado um banco e um usuário próprios do projeto. O Mailpit sobe num container separado. API e front rodam com `npm run dev`; nada vai para servidor.

```bash
# 1. Descobrir o nome do container Postgres que já existe
docker ps --filter ancestor=postgres

# 2. Criar usuário e banco do projeto dentro dele (troque <container> e a senha)
docker exec -it <container> psql -U postgres -c "CREATE USER gestao WITH PASSWORD 'gestao';"
docker exec -it <container> psql -U postgres -c "CREATE DATABASE gestao_veiculos OWNER gestao;"
docker exec -it <container> psql -U postgres -c "CREATE DATABASE gestao_veiculos_test OWNER gestao;"

# 3. Mailpit (único container novo)
docker run -d --name mailpit --restart unless-stopped -p 1025:1025 -p 8025:8025 axllent/mailpit
```

Se o superusuário do seu container não for `postgres`, use o que está no `POSTGRES_USER` dele. O banco `_test` fica separado para os testes de API não apagarem seus dados.

**`.env` da API**

```
DATABASE_URL=postgresql://gestao:gestao@localhost:5432/gestao_veiculos
JWT_SECRET=troque-isto
APP_URL=http://localhost:4200
MAIL_DRIVER=smtp          # smtp (Mailpit) | ses
MAIL_FROM=frota@gwcdigital.com.br
SMTP_HOST=localhost
SMTP_PORT=1025
AWS_REGION=us-east-2
AWS_ACCESS_KEY_ID=        # só com MAIL_DRIVER=ses
AWS_SECRET_ACCESS_KEY=
```

**Testes**

- Domínio e casos de uso: unitários com repositórios em memória, `FakeMailSender` e `FixedClock` (ex.: plano com óleo a cada 10.000 km, último em 40.000, hodômetro 49.600 → alerta)
- API: Supertest contra um Postgres de teste; o fluxo de reset de senha lê o e-mail pela API REST do Mailpit e segue o link
- Teste manual com envio real: `MAIL_DRIVER=ses` e destinatário = seu e-mail ou o simulador do SES

## Etapas de entrega

Seis etapas em sequência; cada uma termina com algo rodando de ponta a ponta.

1. **Fundação**: monorepo, banco e usuário no Postgres existente, container do Mailpit, commitlint + husky, Nest com pastas hexagonais, Angular 22 zoneless, porta `MailSender` com `SmtpMailSender`
   - Pronto quando: `POST /dev/test-mail` aparece no Mailpit
2. **Identidade**: cadastro, confirmação de e-mail, login com JWT + refresh, esqueci/redefinir senha, aviso de senha alterada; telas de auth no Angular
   - Pronto quando: o fluxo completo de reset funciona lendo o link no Mailpit
3. **Veículos**: entidade e CRUD, hodômetro com histórico, vencimentos de documentos; telas de lista e formulário
4. **Motoristas**: convite por e-mail, aceite com definição de senha, CNH, atribuição a veículos, `roleGuard`
5. **Manutenção e alertas**: planos por km, `RunDailyAlerts` com `alert_logs`, e-mail de resumo, painel de alertas, rota `/dev/run-alerts`
6. **E-mail real**: `SesMailSender`, domínio verificado no SES, usuário IAM restrito; teste com seu e-mail e com o simulador
   - Pronto quando: um reset de senha chega na sua caixa via SES

## Metodologia: SDD com GitHub Spec Kit

O projeto segue Spec-Driven Development com o [GitHub Spec Kit](https://github.github.com/spec-kit/): nenhuma etapa vira código antes de ter spec, plano técnico e lista de tarefas revisados. Este documento é a fonte para a constituição e para as specs.

**Instalação** (precisa de `uv` e Python; o init pergunta qual agente de IA você usa)

```bash
uvx --from git+https://github.com/github/spec-kit.git specify init .
```

**Constituição** (`/speckit.constitution`, uma vez): regras fixas que toda spec e todo plano precisam respeitar

- Backend NestJS em arquitetura hexagonal; domínio sem import de Nest, Prisma ou AWS
- Front Angular 22 standalone, signals, zoneless, pastas por tipo (pages, components, services, models), UI só com Angular Material
- Postgres no container existente; e-mail só pela porta `MailSender`, Mailpit no dev
- Testes de domínio obrigatórios para cada regra de negócio
- Conventional Commits em português, sem `Co-Authored-By`

**Ciclo por etapa** (cada etapa do roadmap vira uma feature em `specs/NNN-nome/`)

| Passo | Comando              | Saída                                                    |
| ----- | -------------------- | -------------------------------------------------------- |
| 1     | `/speckit.specify`   | spec.md: o que e por quê, sem tecnologia                 |
| 2     | `/speckit.clarify`   | Perguntas sobre pontos vagos, respostas gravadas na spec |
| 3     | `/speckit.plan`      | plan.md: como, com a stack deste documento               |
| 4     | `/speckit.tasks`     | tasks.md: tarefas pequenas e testáveis                   |
| 5     | `/speckit.analyze`   | Checagem de consistência entre spec, plano e tarefas     |
| 6     | `/speckit.implement` | Código, um commit por tarefa                             |

Versões recentes do Spec Kit também expõem os comandos como skills (`/speckit-plan` em vez de `/speckit.plan`); o fluxo é o mesmo.

**Primeiras features**: `001-fundacao`, `002-identidade`, `003-veiculos`, `004-motoristas`, `005-manutencao-alertas`, `006-email-ses`. A pasta `specs/` e a `.specify/` vão para o Git junto com o código.

## Estratégia de commits

Conventional Commits em português, um commit por mudança lógica, sem linha `Co-Authored-By` nem qualquer outro trailer de coautoria.

**Formato**: `tipo(escopo): descrição no imperativo`, até 72 caracteres, sem ponto final. Corpo opcional explicando o porquê.

| Tipo       | Quando usar                               | Exemplo                                                   |
| ---------- | ----------------------------------------- | --------------------------------------------------------- |
| feat       | Funcionalidade nova                       | `feat(identity): adiciona fluxo de redefinição de senha`  |
| fix        | Correção de bug                           | `fix(fleet): impede hodômetro menor que a última leitura` |
| refactor   | Mudança interna sem alterar comportamento | `refactor(mail): extrai porta MailSender`                 |
| test       | Só testes                                 | `test(alerts): cobre manutenção atrasada com FixedClock`  |
| chore      | Config, dependências, scripts             | `chore: configura eslint e prettier`                      |
| docs       | README, documentação                      | `docs: explica setup do banco no container existente`     |
| build / ci | Docker, pipelines                         | `ci: roda testes no push`                                 |

**Escopos**: `api`, `web`, `identity`, `fleet`, `alerts`, `mail`, `db`.

**Branches e fluxo**

- `main` sempre rodando; uma branch por etapa ou funcionalidade: `feat/identity-reset-senha`, `fix/hodometro`
- Merge na `main` com squash quando a branch tiver commits de "wip"; rebase quando os commits já estiverem limpos
- Migration do banco no mesmo commit da mudança de schema que ela acompanha

**Ferramentas para garantir o padrão**

- commitlint com `@commitlint/config-conventional` + husky no hook `commit-msg`
- Regra extra no commitlint recusando trailers `Co-Authored-By`, para nenhum commit sair com coautoria por engano
- lint-staged no `pre-commit` rodando eslint e prettier só nos arquivos alterados
