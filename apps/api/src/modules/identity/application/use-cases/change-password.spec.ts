import type { Actor } from '../../../../shared/application/actor.js';
import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { ChangePassword } from './change-password.js';
import { Login } from './login.js';

describe('ChangePassword', () => {
  let kit: IdentityTestKit;
  let change: ChangePassword;
  let actor: Actor;
  let outraSessao: string;

  const entrar = (password: string) =>
    new Login(kit).execute({ email: 'ana@exemplo.com', password });

  beforeEach(async () => {
    kit = identityTestKit();
    const user = await seedOwner(kit);
    const atual = await entrar('segredo123');
    outraSessao = (await entrar('segredo123')).sessionId;
    actor = {
      userId: user.id,
      role: 'OWNER',
      fleetId: user.fleetId!,
      sessionId: atual.sessionId,
    };
    kit.mail.sent.length = 0;
    change = new ChangePassword(kit);
  });

  it('troca a senha, mantém a sessão atual, revoga as outras e avisa por e-mail', async () => {
    await change.execute(actor, { currentPassword: 'segredo123', newPassword: 'novaSenha1' });

    const now = kit.clock.now();
    expect((await kit.sessions.findById(actor.sessionId))!.isActive(now)).toBe(true);
    expect((await kit.sessions.findById(outraSessao))!.isActive(now)).toBe(false);
    await expect(entrar('segredo123')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(entrar('novaSenha1')).resolves.toBeDefined();
    expect(kit.mail.sent).toHaveLength(1);
    expect(kit.mail.last()).toMatchObject({
      to: 'ana@exemplo.com',
      subject: 'Sua senha foi alterada',
    });
  });

  it('senha atual errada → WRONG_CURRENT_PASSWORD, sem mudar nada', async () => {
    await expect(
      change.execute(actor, { currentPassword: 'errada123', newPassword: 'novaSenha1' }),
    ).rejects.toMatchObject({ code: 'WRONG_CURRENT_PASSWORD' });

    expect((await kit.sessions.findById(outraSessao))!.isActive(kit.clock.now())).toBe(true);
    expect(kit.mail.sent).toHaveLength(0);
  });

  it('nova igual à atual → SAME_PASSWORD', async () => {
    await expect(
      change.execute(actor, { currentPassword: 'segredo123', newPassword: 'segredo123' }),
    ).rejects.toMatchObject({ code: 'SAME_PASSWORD' });
  });

  it('nova fraca → WEAK_PASSWORD', async () => {
    await expect(
      change.execute(actor, { currentPassword: 'segredo123', newPassword: 'fraca' }),
    ).rejects.toMatchObject({ code: 'WEAK_PASSWORD' });
  });
});
