# Quickstart: validar a Identidade

Pré-requisitos: a 001 validada (Postgres, Mailpit, `.env`), e `npm run db:migrate` aplicado.

## 1. Cadastro e confirmação (US1)

1. `npm run dev` → `http://localhost:4200/cadastro`; cadastrar "Ana", `ana@exemplo.com`, `segredo123`.
2. Mensagem "Enviamos um link de confirmação…"; em `http://localhost:8025`, "Confirme seu e-mail".
3. Abrir o link e clicar em "Confirmar e-mail" → "E-mail confirmado" → entrar. Abrir o mesmo link de novo → "link inválido ou expirado".
4. Cadastrar de novo com o mesmo e-mail → mesma mensagem; chega "Você já tem uma conta".

## 2. Sessão (US2)

1. Entrar com senha errada e com e-mail inexistente → mesma mensagem.
2. Entrar certo → `/painel` mostra "Olá, Ana" e "Frota de Ana".
3. Recarregar a página e fechar/reabrir o navegador → continua dentro.
4. Sair → `/painel` leva ao login.
5. `curl -i http://localhost:3000/api/auth/me` → `401 UNAUTHENTICATED`.

## 3. Redefinição (US3, critério de pronto)

1. `/esqueci-senha` com `ana@exemplo.com` e com `ninguem@exemplo.com` → mesma mensagem; só a Ana recebe.
2. Abrir o link, definir `novaSenha1` → chega "Sua senha foi alterada"; a senha antiga não entra mais.
3. Usar o link de novo → recusado.

## 4. Alterar senha (US4)

1. Entrar em dois navegadores; em um, `/alterar-senha` com a atual errada → "Senha atual incorreta".
2. Com a atual certa → o navegador atual continua; o outro cai para o login na próxima renovação.

## 5. Automático

```bash
npm test                          # domínio, casos de uso, e2e HTTP em memória, front
npm run test:e2e:db -w api        # reset lendo o link no Mailpit (banco _test + Mailpit no ar)
```
