import { createMailSender } from './mail-sender.factory.js';
import { SafeMailSender } from './safe-mail-sender.js';
import { SmtpMailSender } from './smtp-mail-sender.js';

describe('createMailSender', () => {
  it('com MAIL_DRIVER=smtp entrega um SafeMailSender envolvendo o SmtpMailSender', () => {
    const sender = createMailSender({
      MAIL_DRIVER: 'smtp',
      MAIL_FROM: 'frota@gwcdigital.com.br',
      SMTP_HOST: 'localhost',
      SMTP_PORT: 1025,
    });

    expect(sender).toBeInstanceOf(SafeMailSender);
    expect((sender as SafeMailSender).inner).toBeInstanceOf(SmtpMailSender);
  });
});
