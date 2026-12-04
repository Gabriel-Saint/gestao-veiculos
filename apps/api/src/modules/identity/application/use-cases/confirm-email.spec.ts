import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { ConfirmEmail } from './confirm-email.js';
import { RegisterOwner } from './register-owner.js';

describe('ConfirmEmail', () => {
  let kit: IdentityTestKit;
  let confirm: ConfirmEmail;
  let token: string;

  beforeEach(async () => {
    kit = identityTestKit();
    confirm = new ConfirmEmail(kit);
    await new RegisterOwner(kit).execute({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'segredo123',
    });
    token = kit.mail.tokenFor('ana@exemplo.com')!;
  });

  it('token válido ativa a conta e não pode ser usado de novo', async () => {
    await confirm.execute({ token });

    expect((await kit.users.findByEmail('ana@exemplo.com'))!.status).toBe('ACTIVE');
    await expect(confirm.execute({ token })).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });

  it('token expirado (24 h + 1 s) é recusado', async () => {
    kit.clock.advance(24 * 3_600_000 + 1000);

    await expect(confirm.execute({ token })).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
    expect((await kit.users.findByEmail('ana@exemplo.com'))!.status).toBe('PENDING');
  });

  it('token inexistente é recusado', async () => {
    await expect(confirm.execute({ token: 'nao-existe' })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });

  it('token de outro tipo é recusado', async () => {
    const t = await kit.tokens.findByHash(kit.tokenGenerator.hash(token));
    const { AuthToken } = await import('../../domain/auth-token.js');
    const other = kit.tokenGenerator.generate();
    await kit.tokens.save(
      AuthToken.issue({
        id: 'reset-1',
        userId: t!.userId,
        type: 'RESET_PASSWORD',
        tokenHash: other.hash,
        now: kit.clock.now(),
      }),
    );

    await expect(confirm.execute({ token: other.value })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
  });
});
