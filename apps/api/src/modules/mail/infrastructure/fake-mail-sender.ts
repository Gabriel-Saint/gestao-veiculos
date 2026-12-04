import type { MailMessage, MailSender } from '../application/ports/mail-sender.js';

/** Guarda as mensagens em memória. Usado nos testes de casos de uso. */
export class FakeMailSender implements MailSender {
  readonly sent: MailMessage[] = [];
  failNext = false;

  async send(msg: MailMessage): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('falha simulada de envio');
    }
    this.sent.push(msg);
  }

  last(): MailMessage | undefined {
    return this.sent.at(-1);
  }

  /** Extrai o token do último link enviado para `to`. */
  tokenFor(to: string): string | undefined {
    const msg = [...this.sent].reverse().find((m) => m.to === to);
    return msg?.text.match(/token=([A-Za-z0-9_-]+)/)?.[1];
  }
}
