import { identityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { GetCurrentUser } from './get-current-user.js';

describe('GetCurrentUser', () => {
  it('devolve os dados do usuário e da frota', async () => {
    const kit = identityTestKit();
    const user = await seedOwner(kit);

    const me = await new GetCurrentUser(kit).execute({
      userId: user.id,
      role: 'OWNER',
      fleetId: user.fleetId!,
      sessionId: 's1',
    });

    expect(me).toEqual({
      id: user.id,
      name: 'Ana',
      email: 'ana@exemplo.com',
      role: 'OWNER',
      fleet: { id: user.fleetId, name: 'Frota de Ana' },
    });
  });

  it('usuário removido vira sessão inválida', async () => {
    const kit = identityTestKit();
    await expect(
      new GetCurrentUser(kit).execute({ userId: 'x', role: 'OWNER', fleetId: 'f', sessionId: 's' }),
    ).rejects.toMatchObject({ code: 'INVALID_SESSION' });
  });
});
