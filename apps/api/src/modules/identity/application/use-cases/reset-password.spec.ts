import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { Login } from './login.js';
import { RequestPasswordReset } from './request-password-reset.js';
import { ResetPassword } from './reset-password.js';

describe('ResetPassword', () => {
  let kit: IdentityTestKit;
  let reset: ResetPassword;

  const pedirLink = async (email = 'ana@exemplo.com') => {
    await new RequestPasswordReset(kit).execute({ email });
    return kit.mail.tokenFor(email)!;
  };
  const entrar = (password: string, email = 'ana@exemplo.com') =>
    new Login(kit).execute({ email, password });

  beforeEach(() => {
    kit = identityTestKit();
    reset = new ResetPassword(kit);
  });

  it('token válido troca a senha, revoga as sessões e avisa por e-mail', async () => {
    await seedOwner(kit);
    const sessao = await entrar('segredo123');
    const token = await pedirLink();
    kit.clock.advance(29 * 60_000);

    await reset.execute({ token, password: 'novaSenha1' });

    await expect(entrar('segredo123')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(entrar('novaSenha1')).resolves.toBeDefined();
    expect((await kit.sessions.findById(sessao.sessionId))!.isActive(kit.clock.now())).toBe(false);
    expect(kit.mail.last()).toMatchObject({
      to: 'ana@exemplo.com',
      subject: 'Sua senha foi alterada',
    });
  });

  it('não pode ser usado duas vezes', async () => {
    await seedOwner(kit);
    const token = await pedirLink();
    await reset.execute({ token, password: 'novaSenha1' });

    await expect(reset.execute({ token, password: 'outraSenha2' })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });

  it('token expirado (30 min + 1 s) é recusado', async () => {
    await seedOwner(kit);
    const token = await pedirLink();
    kit.clock.advance(30 * 60_000 + 1000);

    await expect(reset.execute({ token, password: 'novaSenha1' })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });

  it('senha fraca é recusada sem gastar o token', async () => {
    await seedOwner(kit);
    const token = await pedirLink();

    await expect(reset.execute({ token, password: 'curta' })).rejects.toMatchObject({
      code: 'WEAK_PASSWORD',
    });
    await reset.execute({ token, password: 'novaSenha1' });
  });

  it('ativa a conta pendente, já que o link provou a posse do e-mail', async () => {
    await seedOwner(kit, { confirm: false });
    const token = await pedirLink();

    await reset.execute({ token, password: 'novaSenha1' });

    expect((await kit.users.findByEmail('ana@exemplo.com'))!.isActive).toBe(true);
  });

  it('token de confirmação de e-mail não serve para redefinir', async () => {
    await seedOwner(kit, { confirm: false });
    const confirmacao = kit.mail.tokenFor('ana@exemplo.com')!;

    await expect(
      reset.execute({ token: confirmacao, password: 'novaSenha1' }),
    ).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });
});
