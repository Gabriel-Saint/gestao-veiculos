# Research: Identidade

Sem `NEEDS CLARIFICATION` no Technical Context (a única dúvida da spec foi resolvida: alterar senha logado entra).

## R1. Autenticação sem Passport

- **Decision**: guard global próprio (`APP_GUARD`) que lê `Authorization: Bearer`, valida com `JwtService`
  (`@nestjs/jwt`, HS256, `JWT_SECRET`) e põe o `Actor` em `request.actor`; `@Public()` libera rotas.
- **Rationale**: um único fluxo (JWT), ~30 linhas; Passport adicionaria estratégias e tipos sem ganho.
- **Alternatives considered**: `@nestjs/passport` + `passport-jwt`; `@nestjs/authentication` (abstração maior
  do que o MVP precisa).

## R2. Formato do access token

- **Decision**: JWT `{ sub: userId, role, fleetId, sid: sessionId }`, expira em 15 min (`JWT_ACCESS_TTL=900`).
- **Rationale**: `sid` permite à alteração de senha manter a sessão atual e revogar as outras (FR-022).

## R3. Refresh token e rotação

- **Decision**: valor do cookie `rt` = `<sessionId>.<segredo>`, segredo de 32 bytes base64url; no banco só
  `sha256(segredo)`. Cada `/auth/refresh` revoga a sessão e cria outra (`replaced_by_id` aponta para a nova).
  Cookie `httpOnly`, `sameSite=lax`, `path=/api/auth`, `secure` em produção, `maxAge` 7 dias.
- **Rationale**: o id permite achar a linha sem varrer hashes; o hash impede uso de um vazamento do banco.
- **Duas abas (edge case)**: se o refresh chega com uma sessão revogada **por rotação** há menos de 10 s, a API
  emite uma nova sessão a partir dela em vez de recusar; revogação por logout ou troca de senha nunca tem
  tolerância. No front, um único refresh por aba (promise compartilhada no interceptor).
- **Alternatives considered**: refresh sem rotação (vazamento vale 7 dias); lock distribuído (exagero local).

## R4. Hash de senha

- **Decision**: `argon2` (argon2id, parâmetros padrão da lib). No login com e-mail inexistente, roda `verify`
  contra um hash fixo para igualar o tempo de resposta (SC-004).
- **Alternatives considered**: bcrypt (pior contra GPU), scrypt (menos ergonômico).

## R5. Tokens de e-mail

- **Decision**: `CryptoTokenGenerator` → 32 bytes `randomBytes` em base64url; guarda `sha256` hex
  (`token_hash` único). Validade: confirmação 24 h, reset 30 min (convite 72 h na 004). Gerar um token novo
  marca como usados os ativos do mesmo usuário e tipo.
- **Rationale**: SHA-256 basta para valores de alta entropia (não precisa de argon2); busca por igualdade.

## R6. Onde o token é consumido

- **Decision**: o e-mail aponta para a interface (`APP_URL/confirmar-email?token=...`); a página mostra o botão
  "Confirmar e-mail" e só o clique chama `POST /auth/confirm-email` (edge case da spec). Reset: a página só envia
  o token junto com a senha nova.
- **Rationale**: GET nunca muda estado; scanners e previews de e-mail que abrem links não consomem tokens.

## R7. Respostas uniformes

- **Decision**: register, resend-confirmation e forgot-password respondem sempre `202` com mensagem fixa;
  login falho responde sempre `401 INVALID_CREDENTIALS`. Exceção consciente: conta pendente **com senha
  correta** recebe `403 EMAIL_NOT_CONFIRMED` (FR-008) — revela a conta só a quem já sabe a senha.

## R8. Cadastro atômico com frota

- **Decision**: `UserRepository.createOwnerWithFleet(user, fleet)` faz, numa transação Prisma, insert do usuário
  (sem frota), insert da frota e update de `users.fleet_id` (FKs circulares `users.fleet_id` ↔ `fleets.owner_id`).

## R9. Migrations sem banco disponível

- **Decision**: gerar o SQL com `prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script` em
  `prisma/migrations/<timestamp>_identidade/migration.sql`; aplicar com `npm run db:migrate` (dev) ou
  `db:deploy`; o `test:e2e:db` aplica com `migrate deploy` antes dos testes.
- **Rationale**: a migration vai no mesmo commit do schema (constituição) mesmo sem o Postgres ligado agora.

## R10. Front: sessão e renovação

- **Decision**: `AuthService` com `signal<Usuario | null>` e o access token só em memória; `provideAppInitializer`
  tenta `POST /auth/refresh` ao abrir o app para restaurar a sessão (o cookie faz isso funcionar após fechar o
  navegador, SC-006). `authInterceptor` anexa o Bearer em `/api/*` (exceto `/api/auth/*` públicas) e, no 401,
  faz um único refresh compartilhado e repete a chamada; se falhar, limpa a sessão e vai para `/login?returnUrl`.
- **Rationale**: token fora do `localStorage` (XSS) e sessão sobrevivendo ao reload pelo cookie.

## R11. Formulários

- **Decision**: formulários reativos tipados (`FormBuilder.nonNullable`) com `senhaForteValidator`
  (≥ 8, letra e número) e validação de confirmação no cadastro/redefinição/alteração.
- **Alternatives considered**: Signal Forms (ainda marcados como experimentais no Angular 22.3).

## R12. Painel provisório e a tela de status

- **Decision**: `/painel` (logado) mostra "Olá, {nome}" e a frota; `/` redireciona para `/painel`. A tela de
  estado da API da 001 passa para `/status` (pública), sem mudar comportamento.
