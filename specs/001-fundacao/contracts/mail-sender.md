# Contrato da porta MailSender

```ts
export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}
export interface MailSender {
  send(msg: MailMessage): Promise<void>;
}
export const MAIL_SENDER: unique symbol;
```

| Implementação    | Onde           | Comportamento                                                                              |
| ---------------- | -------------- | ------------------------------------------------------------------------------------------ |
| `SmtpMailSender` | infraestrutura | Nodemailer → `SMTP_HOST:SMTP_PORT` (Mailpit), remetente `MAIL_FROM`                        |
| `FakeMailSender` | testes         | guarda em `sent[]`; `failNext` simula falha; `tokenFor(to)` extrai `token=` do último link |
| `SafeMailSender` | decorador      | 2 tentativas com 1 s de intervalo; nunca lança; loga sucesso e falha                       |
| `SesMailSender`  | feature 006    | —                                                                                          |

Garantias para quem chama a porta injetada (`MAIL_SENDER`):

- `send` nunca rejeita (o injetado é sempre o `SafeMailSender`).
- O meio de envio é escolhido só por `MAIL_DRIVER`.
