import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { Login } from './login.js';
import { Logout } from './logout.js';

describe('Logout', () => {
  let kit: IdentityTestKit;

  beforeEach(async () => {
    kit = identityTestKit();
    await seedOwner(kit);
  });

  const entrar = async () =>
    (await new Login(kit).execute({ email: 'ana@exemplo.com', password: 'segredo123' }))
      .refreshToken;

  it('revoga só a sessão do cookie', async () => {
    const a = await entrar();
    const b = await entrar();

    await new Logout(kit).execute({ refreshToken: a });

    const now = kit.clock.now();
    expect((await kit.sessions.findById(a.split('.')[0]))!.isActive(now)).toBe(false);
    expect((await kit.sessions.findById(b.split('.')[0]))!.isActive(now)).toBe(true);
  });

  it('ignora cookie ausente, mal formado ou com segredo errado', async () => {
    const a = await entrar();
    const logout = new Logout(kit);

    await logout.execute({ refreshToken: undefined });
    await logout.execute({ refreshToken: 'lixo' });
    await logout.execute({ refreshToken: `${a.split('.')[0]}.errado` });

    expect((await kit.sessions.findById(a.split('.')[0]))!.isActive(kit.clock.now())).toBe(true);
  });
});
