import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { Login } from './login.js';

describe('Login', () => {
  let kit: IdentityTestKit;
  let login: Login;

  beforeEach(() => {
    kit = identityTestKit();
    login = new Login(kit);
  });

  it('conta ativa recebe access token, refresh e uma sessão de 7 dias', async () => {
    const user = await seedOwner(kit);

    const s = await login.execute({ email: 'ANA@exemplo.com', password: 'segredo123' });

    expect(s.accessToken).toMatch(/^access:/);
    expect(s.expiresIn).toBe(900);
    expect(s.refreshToken).toMatch(/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/);
    expect(s.user).toEqual({
      id: user.id,
      name: 'Ana',
      email: 'ana@exemplo.com',
      role: 'OWNER',
      fleet: { id: user.fleetId, name: 'Frota de Ana' },
    });
    const session = await kit.sessions.findById(s.refreshToken.split('.')[0]);
    expect(session!.expiresAt.toISOString()).toBe('2026-12-11T12:00:00.000Z');
  });

  it('senha errada e e-mail inexistente dão o mesmo erro e passam pelo hasher', async () => {
    await seedOwner(kit);
    const before = kit.hasher.verifications;

    const errada = login.execute({ email: 'ana@exemplo.com', password: 'outra1234' });
    const inexistente = login.execute({ email: 'ninguem@exemplo.com', password: 'segredo123' });
    const invalido = login.execute({ email: 'nao-e-email', password: 'segredo123' });

    for (const p of [errada, inexistente, invalido]) {
      await expect(p).rejects.toMatchObject({
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha inválidos',
      });
    }
    expect(kit.hasher.verifications - before).toBe(3);
  });

  it('conta pendente com a senha certa precisa confirmar o e-mail', async () => {
    await seedOwner(kit, { confirm: false });

    await expect(
      login.execute({ email: 'ana@exemplo.com', password: 'segredo123' }),
    ).rejects.toMatchObject({ code: 'EMAIL_NOT_CONFIRMED' });
  });
});
