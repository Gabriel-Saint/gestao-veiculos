import { SESv2Client } from '@aws-sdk/client-sesv2';
import type { Env } from '../../../shared/infrastructure/config.js';
import type { MailSender } from '../application/ports/mail-sender.js';
import { SafeMailSender } from './safe-mail-sender.js';
import { SesMailSender } from './ses-mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

type MailEnv = Pick<
  Env,
  | 'MAIL_DRIVER'
  | 'MAIL_FROM'
  | 'SMTP_HOST'
  | 'SMTP_PORT'
  | 'AWS_REGION'
  | 'AWS_ACCESS_KEY_ID'
  | 'AWS_SECRET_ACCESS_KEY'
>;

/** Escolhe o adaptador por MAIL_DRIVER e sempre o envolve no SafeMailSender. */
export function createMailSender(env: MailEnv): MailSender {
  switch (env.MAIL_DRIVER) {
    case 'smtp':
      return new SafeMailSender(new SmtpMailSender(env.MAIL_FROM, env.SMTP_HOST, env.SMTP_PORT));
    case 'ses': {
      // credenciais explícitas do .env (validadas na subida), nunca a cadeia padrão da máquina
      const client = new SESv2Client({
        region: env.AWS_REGION,
        credentials: {
          accessKeyId: env.AWS_ACCESS_KEY_ID ?? '',
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY ?? '',
        },
      });
      return new SafeMailSender(new SesMailSender(client, env.MAIL_FROM));
    }
  }
}
