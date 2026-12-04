import { createMailSender } from './mail-sender.factory.js';
import { SafeMailSender } from './safe-mail-sender.js';
import { SesMailSender } from './ses-mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

describe('createMailSender', () => {
  it('com MAIL_DRIVER=smtp entrega um SafeMailSender envolvendo o SmtpMailSender', () => {
    const sender = createMailSender({
      MAIL_DRIVER: 'smtp',
      MAIL_FROM: 'frota@gwcdigital.com.br',
      SMTP_HOST: 'localhost',
      SMTP_PORT: 1025,
      AWS_REGION: 'us-east-2',
    });

    expect(sender).toBeInstanceOf(SafeMailSender);
    expect((sender as SafeMailSender).inner).toBeInstanceOf(SmtpMailSender);
  });

  it('com MAIL_DRIVER=ses entrega um SafeMailSender envolvendo o SesMailSender na região pedida', async () => {
    const sender = createMailSender({
      MAIL_DRIVER: 'ses',
      MAIL_FROM: 'frota@gwcdigital.com.br',
      SMTP_HOST: 'localhost',
      SMTP_PORT: 1025,
      AWS_REGION: 'us-east-2',
      AWS_ACCESS_KEY_ID: 'AKIAEXEMPLO',
      AWS_SECRET_ACCESS_KEY: 'segredo',
    });

    expect(sender).toBeInstanceOf(SafeMailSender);
    const inner = (sender as SafeMailSender).inner as SesMailSender;
    expect(inner).toBeInstanceOf(SesMailSender);
    const client = (inner as unknown as { client: { config: { region: () => Promise<string> } } })
      .client;
    await expect(client.config.region()).resolves.toBe('us-east-2');
  });
});
