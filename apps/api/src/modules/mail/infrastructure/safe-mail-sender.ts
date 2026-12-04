import { Logger } from '@nestjs/common';
import type { MailMessage, MailSender } from '../application/ports/mail-sender.js';

/**
 * Decorador da porta: envio de e-mail nunca derruba quem chamou.
 * Tenta mais uma vez após `retryDelayMs` e, se falhar de novo, só registra no log.
 */
export class SafeMailSender implements MailSender {
  private readonly logger = new Logger('Mail');

  constructor(
    readonly inner: MailSender,
    private readonly retryDelayMs = 1000,
  ) {}

  /** `true` se entregou; `false` se esgotou as tentativas. Nunca rejeita. */
  async send(msg: MailMessage): Promise<boolean> {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await this.inner.send(msg);
        this.logger.log(`Enviado "${msg.subject}" para ${msg.to}`);
        return true;
      } catch (error) {
        const reason = describe(error);
        if (attempt === 2) {
          this.logger.error(`Falha ao enviar "${msg.subject}" para ${msg.to}: ${reason}`);
          return false;
        }
        this.logger.warn(`Tentativa ${attempt} falhou (${reason}); tentando de novo`);
        await new Promise((resolve) => setTimeout(resolve, this.retryDelayMs));
      }
    }
    return false;
  }
}

/** Nodemailer devolve AggregateError sem mensagem quando a conexão é recusada. */
function describe(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const code = (error as { code?: string }).code;
  return error.message || code || error.name;
}
