import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { Login } from './login.js';
import { Logout } from './logout.js';
import { RefreshSession } from './refresh-session.js';

describe('RefreshSession', () => {
  let kit: IdentityTestKit;
  let refresh: RefreshSession;
  let token: string;

  beforeEach(async () => {
    kit = identityTestKit();
    refresh = new RefreshSession(kit);
    await seedOwner(kit);
    token = (await new Login(kit).execute({ email: 'ana@exemplo.com', password: 'segredo123' }))
      .refreshToken;
  });

  const sid = (t: string) => t.split('.')[0];

  it('rotaciona: a antiga fica revogada apontando para a nova', async () => {
    const novo = await refresh.execute({ refreshToken: token });

    expect(novo.refreshToken).not.toBe(token);
    const antiga = await kit.sessions.findById(sid(token));
    expect(antiga!.revokedAt).not.toBeNull();
    expect(antiga!.replacedById).toBe(sid(novo.refreshToken));
    expect((await kit.sessions.findById(sid(novo.refreshToken)))!.isActive(kit.clock.now())).toBe(
      true,
    );
  });

  it.each([
    ['sem ponto', 'abc'],
    ['id inexistente', '00000000-0000-4000-8000-999999999999.xyz'],
  ])('recusa token mal formado (%s)', async (_, bad) => {
    await expect(refresh.execute({ refreshToken: bad })).rejects.toMatchObject({
      code: 'INVALID_SESSION',
    });
  });

  it('recusa segredo errado', async () => {
    await expect(
      refresh.execute({ refreshToken: `${sid(token)}.segredo-errado` }),
    ).rejects.toMatchObject({ code: 'INVALID_SESSION' });
  });

  it('recusa sessão expirada (7 dias)', async () => {
    kit.clock.advance(7 * 86_400_000 + 1000);
    await expect(refresh.execute({ refreshToken: token })).rejects.toMatchObject({
      code: 'INVALID_SESSION',
    });
  });

  it('recusa sessão encerrada por logout, mesmo logo depois', async () => {
    await new Logout(kit).execute({ refreshToken: token });
    await expect(refresh.execute({ refreshToken: token })).rejects.toMatchObject({
      code: 'INVALID_SESSION',
    });
  });

  it('duas abas: reuso da antiga até 10 s após a rotação gera outra sessão', async () => {
    await refresh.execute({ refreshToken: token });
    kit.clock.advance(5_000);

    const segunda = await refresh.execute({ refreshToken: token });

    expect(segunda.accessToken).toMatch(/^access:/);
  });

  it('reuso da antiga depois de 10 s é recusado', async () => {
    await refresh.execute({ refreshToken: token });
    kit.clock.advance(10_001);

    await expect(refresh.execute({ refreshToken: token })).rejects.toMatchObject({
      code: 'INVALID_SESSION',
    });
  });
});
