# Data Model: Fundação do projeto

Esta feature não cria tabelas. O schema Prisma só declara o generator e o datasource; as tabelas entram a
partir da `002-identidade`, na migration da feature que as usa.

## MailMessage (valor, porta `MailSender`)

| Campo   | Tipo   | Regras                                                       |
| ------- | ------ | ------------------------------------------------------------ |
| to      | string | e-mail válido (validado na borda HTTP quando vem do usuário) |
| subject | string | não vazio                                                    |
| html    | string | dados do usuário sempre escapados pelo template              |
| text    | string | versão texto equivalente ao HTML                             |

## Env (configuração validada na subida)

| Variável     | Tipo                                    | Padrão                    | Regra                                                |
| ------------ | --------------------------------------- | ------------------------- | ---------------------------------------------------- |
| NODE_ENV     | `development` \| `test` \| `production` | `development`             |                                                      |
| PORT         | inteiro > 0                             | 3000                      |                                                      |
| DATABASE_URL | URL                                     | —                         | obrigatória                                          |
| JWT_SECRET   | string                                  | —                         | obrigatória, ≥ 16 caracteres (usada a partir da 002) |
| APP_URL      | URL                                     | `http://localhost:4200`   |                                                      |
| MAIL_DRIVER  | `smtp`                                  | `smtp`                    | `ses` chega na 006                                   |
| MAIL_FROM    | e-mail                                  | `frota@gwcdigital.com.br` |                                                      |
| SMTP_HOST    | string                                  | `localhost`               |                                                      |
| SMTP_PORT    | inteiro > 0                             | 1025                      |                                                      |

Variável inválida ou ausente → a API não sobe, e a mensagem lista `- VARIÁVEL: motivo` para cada uma.
