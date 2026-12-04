# Quickstart: E-mail real pelo Amazon SES

## Automático (sem AWS)

```bash
npm test -w api        # SesMailSender com cliente falso, fábrica e validação do .env
```

## Manual (envio real)

Pré-requisitos: domínio `gwcdigital.com.br` verificado no SES em `us-east-2`; usuário IAM com a política de
[contracts/mail-config.md](./contracts/mail-config.md) e uma chave de acesso.

1. Em `apps/api/.env`: `MAIL_DRIVER=ses`, `MAIL_FROM=frota@gwcdigital.com.br`, `AWS_REGION=us-east-2`,
   `AWS_ACCESS_KEY_ID=…`, `AWS_SECRET_ACCESS_KEY=…`. Suba com `npm run dev`.
2. Sem a chave: a API não sobe e lista as variáveis faltantes.
3. `curl -X POST localhost:3000/api/dev/test-mail -H 'content-type: application/json' -d '{"to":"success@simulator.amazonses.com"}'`
   → 202 e log "Enviado". Repita com `bounce@` e `complaint@simulator.amazonses.com` (aceitos pelo SES).
4. Mesmo comando com o seu e-mail: "E-mail de teste" chega na caixa de entrada.
5. **Critério de pronto**: em `/esqueci-senha`, peça com o seu e-mail; "Redefinir senha" chega via SES e o link
   redefine a senha.
6. Com uma chave inválida: pedir a redefinição responde normal e o log mostra "Falha ao enviar … " com o motivo,
   sem a chave.
7. Volte para `MAIL_DRIVER=smtp` ao terminar.

## Validação

_A preencher na tarefa de validação manual._
