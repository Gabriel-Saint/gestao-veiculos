import { FakeMailSender } from './fake-mail-sender.js';
import { SafeMailSender } from './safe-mail-sender.js';

const msg = { to: 'a@b.com', subject: 'Assunto', html: '<p>oi</p>', text: 'oi' };

describe('SafeMailSender', () => {
  it('entrega depois de uma falha', async () => {
    const fake = new FakeMailSender();
    fake.failNext = true;

    await expect(new SafeMailSender(fake, 0).send(msg)).resolves.toBe(true);

    expect(fake.sent).toEqual([msg]);
  });

  it('nunca rejeita (devolve false), mesmo falhando sempre, e tenta exatamente 2 vezes', async () => {
    const failing = { send: vi.fn().mockRejectedValue(new Error('SMTP fora do ar')) };

    await expect(new SafeMailSender(failing, 0).send(msg)).resolves.toBe(false);
    expect(failing.send).toHaveBeenCalledTimes(2);
  });

  it('não tenta de novo quando a primeira entrega funciona', async () => {
    const ok = { send: vi.fn().mockResolvedValue(undefined) };

    await new SafeMailSender(ok, 0).send(msg);

    expect(ok.send).toHaveBeenCalledTimes(1);
  });
});
