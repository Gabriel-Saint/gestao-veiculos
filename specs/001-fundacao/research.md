# Research: Fundação do projeto

Nenhum `NEEDS CLARIFICATION` ficou no Technical Context. As decisões abaixo fixam versões e padrões,
conferidos no npm e nos templates oficiais em 2026-12-04.

## R1. Formato de módulo da API

- **Decision**: ESM (`"type": "module"`, `module: nodenext`), imports relativos com `.js`, Vitest.
- **Rationale**: é o que o `nest new` do NestJS 12.0.15 gera; os pacotes `@nestjs/*` 12 são só ESM.
- **Alternatives considered**: CommonJS + Jest (o padrão até o Nest 11), rejeitado por brigar com os pacotes ESM.

## R2. ORM e versão

- **Decision**: Prisma 7.10.1 com o generator `prisma-client` (saída em `src/generated/prisma`,
  `moduleFormat = "esm"`, `importFileExtension = "js"`) e `@prisma/adapter-pg`; URL em `prisma.config.ts`.
- **Rationale**: 7.10.1 é a última estável (`prisma@latest` aponta para `8.0.0-rc.40`). O Prisma 7 exige
  driver adapter e config em arquivo; o client gerado em TS ESM encaixa no build do Nest.
- **Alternatives considered**: TypeORM 1.x (major novo, menos tipagem); Prisma 8 RC (instável).

## R3. Validação de entrada

- **Decision**: Zod 4 com `StandardSchemaValidationPipe` global e `@Body({ schema })`.
- **Rationale**: nativo do Nest 12, sem classes nem decorators de metadata; os mesmos schemas validam o `.env`.
- **Alternatives considered**: class-validator + `ValidationPipe` (dois estilos de schema no projeto).

## R4. Validação da configuração (FR-009)

- **Decision**: `ConfigModule.forRoot({ validate })` chamando um schema Zod que junta todas as falhas numa
  mensagem com o nome de cada variável.
- **Rationale**: falha na subida, com mensagem legível; o tipo `Env` sai do próprio schema.
- **Alternatives considered**: Joi (outra biblioteca, mesmo resultado).

## R5. Garantir que falha de e-mail não derruba a operação (FR-006)

- **Decision**: decorador `SafeMailSender` que envolve o adaptador real, tenta mais uma vez após 1 s e
  registra erro no log em vez de lançar.
- **Rationale**: a regra fica num lugar só e vale para todo adaptador (SMTP hoje, SES na 006).
- **Alternatives considered**: try/catch em cada caso de uso (repetitivo); fila (YAGNI no MVP).

## R6. Abstração de e-mail própria vs. `@nestjs/mail`

- **Decision**: porta própria `MailSender` (`send({ to, subject, html, text })`).
- **Rationale**: a constituição exige que a porta viva em `application/` sem importar Nest; o `@nestjs/mail`
  acoplaria os casos de uso ao framework.
- **Alternatives considered**: `@nestjs/mail` (rejeitado pelo princípio I).

## R7. Onde ficam os templates de e-mail

- **Decision**: funções puras em `modules/mail/application/templates/`, que recebem dados e devolvem
  `{ subject, html, text }`, com escape de HTML.
- **Rationale**: os casos de uso das próximas features precisam montar mensagens sem importar
  `infrastructure` (regra de dependência). O adaptador continua sem conhecer regra.
- **Alternatives considered**: `mail/infrastructure/templates` (como no plano original): forçaria o
  `application` a depender do `infrastructure`.

## R8. Telemetria do template do Nest

- **Decision**: remover `@nestjs/observe` e `@nestjs/mau` gerados pelo `nest new`.
- **Rationale**: enviam dados a um serviço externo; o princípio VII só admite o SES.

## R9. Front falando com a API (FR-011)

- **Decision**: `proxy.conf.json` no `ng serve` mandando `/api` para `http://localhost:3000`;
  `provideHttpClient(withFetch())`.
- **Rationale**: mesma origem no dev, sem CORS, e os cookies de sessão da 002 funcionam sem `SameSite=None`.
- **Alternatives considered**: CORS com credenciais (fica para quando o front for para a Vercel).

## R10. Tema

- **Decision**: `@include mat.theme((color: (primary: mat.$azure-palette, tertiary: mat.$blue-palette),
typography: Roboto, density: 0))` em `html`, com `color-scheme: light dark`.
- **Rationale**: API oficial de temas M3 do Angular Material 22.

## R11. Padrão de commits (FR-012, FR-013)

- **Decision**: husky 9 (`commit-msg` → `commitlint --edit`, `pre-commit` → `lint-staged`); commitlint 21
  com `@commitlint/config-conventional`, `header-max-length 72`, `scope-enum` com os escopos do projeto,
  `subject-full-stop never .` e a regra local `sem-coautoria` (plugin inline que recusa `^co-authored-by:`).
- **Rationale**: tudo no próprio repositório, ativado pelo `prepare` do `npm install`.
- **Note**: o escopo `specs` entra na lista para commits de artefatos do Spec Kit.

## R12. Health check (FR-010)

- **Decision**: `GET /api/health` público, que roda `SELECT 1` via Prisma e responde
  `{ status: 'ok' | 'degraded', database: 'up' | 'down' }` com 200 ou 503.
- **Rationale**: uma consulta basta; `@nestjs/terminus` seria dependência sem necessidade (YAGNI).

## R13. Preparo do banco (FR-003)

- **Decision**: `infra/setup-db.sh <container> [superusuario]` usando `docker exec psql`, com `DO $$ ... IF NOT
EXISTS` para o usuário e checagem em `pg_database` para cada banco. O usuário `gestao` ganha `CREATEDB`,
  porque o `prisma migrate dev` precisa criar o shadow database.
- **Rationale**: pode rodar quantas vezes quiser (SC-004) e funciona no Git Bash do Windows.
