import type { Env } from '../../../shared/infrastructure/config.js';
import type { MailSender } from '../application/ports/mail-sender.js';
import { SafeMailSender } from './safe-mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

type MailEnv = Pick<Env, 'MAIL_DRIVER' | 'MAIL_FROM' | 'SMTP_HOST' | 'SMTP_PORT'>;

/** Escolhe o adaptador por MAIL_DRIVER e sempre o envolve no SafeMailSender. */
export function createMailSender(env: MailEnv): MailSender {
  switch (env.MAIL_DRIVER) {
    case 'smtp':
      return new SafeMailSender(new SmtpMailSender(env.MAIL_FROM, env.SMTP_HOST, env.SMTP_PORT));
  }
}
