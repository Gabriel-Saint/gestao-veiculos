import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { RequestPasswordReset } from './request-password-reset.js';
import { ResetPassword } from './reset-password.js';

describe('RequestPasswordReset', () => {
  let kit: IdentityTestKit;
  let request: RequestPasswordReset;

  beforeEach(async () => {
    kit = identityTestKit();
    await seedOwner(kit);
    kit.mail.sent.length = 0;
    request = new RequestPasswordReset(kit);
  });

  it('conta existente recebe "Redefinir senha" com o link da tela de redefinição', async () => {
    await request.execute({ email: 'ANA@exemplo.com' });

    const mail = kit.mail.last()!;
    expect(mail.to).toBe('ana@exemplo.com');
    expect(mail.subject).toBe('Redefinir senha');
    expect(mail.text).toContain('http://localhost:4200/redefinir-senha?token=');
  });

  it('só o último link vale', async () => {
    await request.execute({ email: 'ana@exemplo.com' });
    const primeiro = kit.mail.tokenFor('ana@exemplo.com')!;
    await request.execute({ email: 'ana@exemplo.com' });
    const segundo = kit.mail.tokenFor('ana@exemplo.com')!;

    const reset = new ResetPassword(kit);
    await expect(reset.execute({ token: primeiro, password: 'novaSenha1' })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
    await reset.execute({ token: segundo, password: 'novaSenha1' });
  });

  it('e-mail inexistente não envia nada e não lança', async () => {
    await request.execute({ email: 'ninguem@exemplo.com' });

    expect(kit.mail.sent).toHaveLength(0);
  });
});
