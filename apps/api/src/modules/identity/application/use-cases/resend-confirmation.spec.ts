import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { RegisterOwner } from './register-owner.js';
import { ResendConfirmation } from './resend-confirmation.js';

describe('ResendConfirmation', () => {
  let kit: IdentityTestKit;
  let resend: ResendConfirmation;

  beforeEach(async () => {
    kit = identityTestKit();
    resend = new ResendConfirmation(kit);
    await new RegisterOwner(kit).execute({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'segredo123',
    });
  });

  it('conta pendente recebe um novo link e o anterior deixa de valer', async () => {
    const first = kit.mail.tokenFor('ana@exemplo.com')!;

    await resend.execute({ email: 'ANA@exemplo.com' });

    const second = kit.mail.tokenFor('ana@exemplo.com')!;
    expect(second).not.toBe(first);
    const old = await kit.tokens.findByHash(kit.tokenGenerator.hash(first));
    expect(old!.isUsable(kit.clock.now())).toBe(false);
  });

  it('conta ativa ou inexistente não recebe nada e não lança', async () => {
    const user = (await kit.users.findByEmail('ana@exemplo.com'))!;
    user.activate();
    await kit.users.save(user);
    const before = kit.mail.sent.length;

    await resend.execute({ email: 'ana@exemplo.com' });
    await resend.execute({ email: 'ninguem@exemplo.com' });

    expect(kit.mail.sent).toHaveLength(before);
  });
});
