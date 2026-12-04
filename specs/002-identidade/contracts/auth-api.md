# Contrato HTTP — /api/auth

Erros de domínio: `{ statusCode, code, message }` (ver 001). Validação Zod: `400` com `message: string[]`.
Senha: ≥ 8 caracteres, ao menos uma letra e um número (`WEAK_PASSWORD`, 400).

| Método | Rota                      | Acesso                | Corpo                              | Sucesso                     | Erros                                                          |
| ------ | ------------------------- | --------------------- | ---------------------------------- | --------------------------- | -------------------------------------------------------------- |
| POST   | /auth/register            | público               | `{ name, email, password }`        | 202 `{ message }`           | 400                                                            |
| POST   | /auth/confirm-email       | público               | `{ token }`                        | 200 `{ message }`           | 400 `INVALID_TOKEN`                                            |
| POST   | /auth/resend-confirmation | público               | `{ email }`                        | 202 `{ message }`           | 400                                                            |
| POST   | /auth/login               | público               | `{ email, password }`              | 200 `Session` + cookie      | 401 `INVALID_CREDENTIALS`, 403 `EMAIL_NOT_CONFIRMED`           |
| POST   | /auth/refresh             | público (cookie `rt`) | —                                  | 200 `Session` + cookie novo | 401 `INVALID_SESSION` (limpa cookie)                           |
| POST   | /auth/logout              | público (cookie `rt`) | —                                  | 204 (limpa cookie)          | —                                                              |
| POST   | /auth/forgot-password     | público               | `{ email }`                        | 202 `{ message }`           | 400                                                            |
| POST   | /auth/reset-password      | público               | `{ token, password }`              | 200 `{ message }`           | 400 `INVALID_TOKEN`, `WEAK_PASSWORD`                           |
| GET    | /auth/me                  | logado                | —                                  | 200 `CurrentUser`           | 401                                                            |
| POST   | /auth/change-password     | logado                | `{ currentPassword, newPassword }` | 204                         | 400 `WRONG_CURRENT_PASSWORD`, `SAME_PASSWORD`, `WEAK_PASSWORD` |

Mensagens fixas:

- register / resend: `"Enviamos um link de confirmação para o seu e-mail"`
- forgot-password: `"Se o e-mail existir, enviamos um link"`
- login falho: `"E-mail ou senha inválidos"`

```ts
type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: 'OWNER' | 'DRIVER';
  fleet: { id: string; name: string };
};
type Session = { accessToken: string; expiresIn: number; user: CurrentUser };
```

Cookie: `rt=<sessionId>.<segredo>; HttpOnly; SameSite=Lax; Path=/api/auth; Max-Age=604800` (+ `Secure` em produção).

## Rotas protegidas

Qualquer rota sem `@Public()` exige `Authorization: Bearer <accessToken>`; sem token, expirado ou inválido →
`401 { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Faça login para continuar' }`.
Públicas: `/api/auth/*` (exceto `me` e `change-password`), `/api/health`, `/api/dev/*`.

## E-mails disparados

| Gatilho                             | Assunto                | Link                                       |
| ----------------------------------- | ---------------------- | ------------------------------------------ |
| register (novo ou pendente), resend | Confirme seu e-mail    | `APP_URL/confirmar-email?token=…` (24 h)   |
| register com conta ativa            | Você já tem uma conta  | `APP_URL/login` e `APP_URL/esqueci-senha`  |
| forgot-password (conta existe)      | Redefinir senha        | `APP_URL/redefinir-senha?token=…` (30 min) |
| reset-password, change-password     | Sua senha foi alterada | sem link de ação                           |
