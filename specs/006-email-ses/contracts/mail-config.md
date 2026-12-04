# Contrato: configuração do envio de e-mail

Nenhuma rota nova. A interface externa desta feature é o `.env` da API e o SES.

## Variáveis

Ver [data-model.md](../data-model.md). Com `MAIL_DRIVER=ses` e alguma variável AWS faltando, a API não sobe:

```text
Variáveis de ambiente inválidas:
  - AWS_ACCESS_KEY_ID: obrigatória com MAIL_DRIVER=ses
  - AWS_SECRET_ACCESS_KEY: obrigatória com MAIL_DRIVER=ses
```

## Permissão IAM mínima

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Action": "ses:SendEmail", "Resource": "*" }]
}
```

## Comportamento

- `smtp`: Nodemailer → Mailpit (`SMTP_HOST:SMTP_PORT`), como antes.
- `ses`: `SendEmailCommand` do SESv2 na região `AWS_REGION`.
- Nos dois: `SafeMailSender` (2 tentativas, log da falha, `false` quando não entregou).
- `POST /api/dev/test-mail { to }` (só desenvolvimento) usa o adaptador ativo.
