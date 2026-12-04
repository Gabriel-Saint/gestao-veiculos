import { SendEmailCommand } from '@aws-sdk/client-sesv2';
import type { MailMessage, MailSender } from '../application/ports/mail-sender.js';

/** O que o adaptador usa do `SESv2Client` (os testes passam um falso, sem rede). */
export interface SesClientLike {
  send(command: SendEmailCommand): Promise<unknown>;
}

const utf8 = (Data: string) => ({ Data, Charset: 'UTF-8' });

/** Envio real pelo Amazon SES (SESv2 `SendEmail`). Erros do SDK sobem para o `SafeMailSender`. */
export class SesMailSender implements MailSender {
  constructor(
    private readonly client: SesClientLike,
    private readonly from: string,
  ) {}

  async send(msg: MailMessage): Promise<void> {
    await this.client.send(
      new SendEmailCommand({
        FromEmailAddress: this.from,
        Destination: { ToAddresses: [msg.to] },
        Content: {
          Simple: {
            Subject: utf8(msg.subject),
            Body: { Html: utf8(msg.html), Text: utf8(msg.text) },
          },
        },
      }),
    );
  }
}
