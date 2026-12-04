# Data Model: E-mail real pelo Amazon SES

Sem tabelas novas nem mudanças no banco.

## Configuração (variáveis de ambiente da API)

| Variável                | Regra                                                                |
| ----------------------- | -------------------------------------------------------------------- |
| `MAIL_DRIVER`           | `smtp` (padrão, Mailpit) ou `ses`                                    |
| `MAIL_FROM`             | e-mail; com `ses`, no domínio verificado (`frota@gwcdigital.com.br`) |
| `AWS_REGION`            | padrão `us-east-2`                                                   |
| `AWS_ACCESS_KEY_ID`     | sem espaços; obrigatória com `ses`                                   |
| `AWS_SECRET_ACCESS_KEY` | sem espaços; obrigatória com `ses`                                   |

## Mensagem

`MailMessage { to, subject, html, text }` (porta existente) → `SendEmailCommand.input`:

```text
FromEmailAddress   = MAIL_FROM
Destination        = { ToAddresses: [to] }
Content.Simple     = { Subject: { Data: subject, Charset: UTF-8 },
                       Body: { Html: { Data: html, Charset: UTF-8 }, Text: { Data: text, Charset: UTF-8 } } }
```
