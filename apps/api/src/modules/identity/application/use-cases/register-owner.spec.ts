import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { RegisterOwner } from './register-owner.js';

describe('RegisterOwner', () => {
  let kit: IdentityTestKit;
  let register: RegisterOwner;
  const input = { name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' };

  beforeEach(() => {
    kit = identityTestKit();
    register = new RegisterOwner(kit);
  });

  it('cria o dono pendente, a frota e envia o link de confirmação', async () => {
    await register.execute(input);

    const user = await kit.users.findByEmail('ana@exemplo.com');
    expect(user).toMatchObject({ role: 'OWNER', status: 'PENDING', name: 'Ana' });
    expect(user!.passwordHash).toBe('hash:segredo123');
    expect(await kit.users.findFleetName(user!.fleetId!)).toBe('Frota de Ana');

    const mail = kit.mail.last()!;
    expect(mail.subject).toBe('Confirme seu e-mail');
    expect(mail.text).toContain('http://localhost:4200/confirmar-email?token=');
    const token = kit.mail.tokenFor('ana@exemplo.com')!;
    const saved = await kit.tokens.findByHash(kit.tokenGenerator.hash(token));
    expect(saved).toMatchObject({ type: 'CONFIRM_EMAIL', userId: user!.id });
  });

  it('com nome da empresa, a frota recebe esse nome sem espaços nas pontas', async () => {
    await register.execute({ ...input, fleetName: '  Transportes Silva ' });
    const user = await kit.users.findByEmail('ana@exemplo.com');
    expect(await kit.users.findFleetName(user!.fleetId!)).toBe('Transportes Silva');
  });

  it.each(['   ', 'x'.repeat(101)])(
    'nome da empresa inválido (%s) é recusado sem criar nada',
    async (fleetName) => {
      await expect(register.execute({ ...input, fleetName })).rejects.toThrow(
        expect.objectContaining({ code: 'INVALID_FLEET_NAME' }),
      );
      expect(kit.users.users.size).toBe(0);
      expect(kit.mail.sent).toHaveLength(0);
    },
  );

  it('trata e-mail com maiúsculas e espaços como o mesmo', async () => {
    await register.execute(input);
    await register.execute({ ...input, email: '  ANA@exemplo.com ' });

    expect(kit.users.users.size).toBe(1);
  });

  it('e-mail de conta pendente reenvia a confirmação e invalida o link anterior', async () => {
    await register.execute(input);
    const first = kit.mail.tokenFor('ana@exemplo.com')!;

    await register.execute(input);

    const second = kit.mail.tokenFor('ana@exemplo.com')!;
    expect(second).not.toBe(first);
    const old = await kit.tokens.findByHash(kit.tokenGenerator.hash(first));
    expect(old!.isUsable(kit.clock.now())).toBe(false);
    expect(kit.users.users.size).toBe(1);
  });

  it('e-mail de conta ativa avisa que a conta existe e não cria nada', async () => {
    await register.execute(input);
    const user = (await kit.users.findByEmail('ana@exemplo.com'))!;
    user.activate();
    await kit.users.save(user);

    await register.execute({ ...input, name: 'Outra Pessoa' });

    expect(kit.mail.last()).toMatchObject({ subject: 'Você já tem uma conta' });
    expect(kit.users.users.size).toBe(1);
    expect((await kit.users.findByEmail('ana@exemplo.com'))!.name).toBe('Ana');
  });

  it('senha fraca é recusada antes de olhar o e-mail', async () => {
    await expect(register.execute({ ...input, password: 'curto1' })).rejects.toMatchObject({
      code: 'WEAK_PASSWORD',
    });
    expect(kit.mail.sent).toHaveLength(0);
  });
});
