import { SendEmailCommand } from '@aws-sdk/client-sesv2';
import { SafeMailSender } from './safe-mail-sender.js';
import { SesMailSender } from './ses-mail-sender.js';

const msg = {
  to: 'ana@exemplo.com',
  subject: 'Redefinir senha',
  html: '<p>Olá, Ana! Ação necessária.</p>',
  text: 'Olá, Ana! Ação necessária.',
};

describe('SesMailSender', () => {
  it('manda um SendEmailCommand com remetente, destinatário, assunto, HTML e texto em UTF-8', async () => {
    const client = { send: vi.fn().mockResolvedValue({ MessageId: 'm-1' }) };

    await new SesMailSender(client, 'frota@gwcdigital.com.br').send(msg);

    expect(client.send).toHaveBeenCalledTimes(1);
    const command = client.send.mock.calls[0][0] as SendEmailCommand;
    expect(command).toBeInstanceOf(SendEmailCommand);
    expect(command.input).toEqual({
      FromEmailAddress: 'frota@gwcdigital.com.br',
      Destination: { ToAddresses: ['ana@exemplo.com'] },
      Content: {
        Simple: {
          Subject: { Data: 'Redefinir senha', Charset: 'UTF-8' },
          Body: {
            Html: { Data: '<p>Olá, Ana! Ação necessária.</p>', Charset: 'UTF-8' },
            Text: { Data: 'Olá, Ana! Ação necessária.', Charset: 'UTF-8' },
          },
        },
      },
    });
  });

  it('repassa o erro do SES', async () => {
    const client = { send: vi.fn().mockRejectedValue(new Error('Email address is not verified')) };
    await expect(new SesMailSender(client, 'frota@gwcdigital.com.br').send(msg)).rejects.toThrow(
      'Email address is not verified',
    );
  });

  it('com o SafeMailSender, recusa do SES vira false após 2 tentativas, com log sem segredo nem corpo', async () => {
    const rejected = Object.assign(new Error('Email address is not verified.'), {
      name: 'MessageRejected',
    });
    const client = { send: vi.fn().mockRejectedValue(rejected) };
    const safe = new SafeMailSender(new SesMailSender(client, 'frota@gwcdigital.com.br'), 0);
    const logs: string[] = [];
    const logger = (safe as unknown as { logger: Record<string, (m: string) => void> }).logger;
    for (const level of ['log', 'warn', 'error']) {
      vi.spyOn(logger, level).mockImplementation((m: string) => void logs.push(m));
    }

    await expect(safe.send(msg)).resolves.toBe(false);

    expect(client.send).toHaveBeenCalledTimes(2);
    const falha = logs.at(-1)!;
    expect(falha).toBe(
      'Falha ao enviar "Redefinir senha" para ana@exemplo.com: Email address is not verified.',
    );
    for (const line of logs) {
      expect(line).not.toContain('Ação necessária');
      expect(line).not.toMatch(/AKIA|secret/i);
    }
  });
});
