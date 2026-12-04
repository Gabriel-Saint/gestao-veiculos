import { User } from '../../domain/user.js';
import { identityTestKit, type IdentityTestKit } from '../../testing/identity-test-kit.js';
import { seedOwner } from '../../testing/seed.js';
import { AcceptInvite } from './accept-invite.js';
import { GetInvite } from './get-invite.js';
import { Login } from './login.js';
import { SendDriverInvite } from './send-driver-invite.js';

const EMAIL = 'carlos@exemplo.com';
const invalid = { code: 'INVALID_TOKEN', message: expect.stringContaining('dono da frota') };

describe('convite de motorista', () => {
  let kit: IdentityTestKit;
  let send: SendDriverInvite;
  let accept: AcceptInvite;
  let info: GetInvite;
  let token: string;

  beforeEach(async () => {
    kit = identityTestKit();
    const owner = await seedOwner(kit);
    await kit.users.save(
      User.restore({
        id: 'user-carlos',
        name: 'Carlos',
        email: EMAIL,
        passwordHash: null,
        role: 'DRIVER',
        status: 'PENDING',
        fleetId: owner.fleetId,
      }),
    );
    send = new SendDriverInvite(kit);
    accept = new AcceptInvite(kit);
    info = new GetInvite(kit);
    await send.execute({ userId: 'user-carlos' });
    token = kit.mail.tokenFor(EMAIL)!;
  });

  it('envia "Convite de motorista" com link para /aceitar-convite', () => {
    const msg = kit.mail.last()!;
    expect(msg.subject).toBe('Convite de motorista');
    expect(msg.text).toContain('http://localhost:4200/aceitar-convite?token=');
  });

  it('não envia para quem já é ativo ou não é motorista', async () => {
    const before = kit.mail.sent.length;
    const ana = await kit.users.findByEmail('ana@exemplo.com');
    await send.execute({ userId: ana!.id });
    await send.execute({ userId: 'nao-existe' });
    expect(kit.mail.sent).toHaveLength(before);
  });

  it('info mostra nome e frota sem consumir o link', async () => {
    const first = await info.execute({ token });
    expect(first.name).toBe('Carlos');
    expect(first.fleetName).toBeTruthy();
    await expect(info.execute({ token })).resolves.toEqual(first);
  });

  it('aceite define a senha, ativa, abre a sessão e o login passa a funcionar', async () => {
    const session = await accept.execute({ token, password: 'segredo123' });

    expect(session.user.role).toBe('DRIVER');
    expect((await kit.users.findByEmail(EMAIL))!.status).toBe('ACTIVE');
    await expect(
      new Login(kit).execute({ email: EMAIL, password: 'segredo123' }),
    ).resolves.toBeDefined();
    await expect(accept.execute({ token, password: 'segredo123' })).rejects.toMatchObject(invalid);
  });

  it('pendente não entra: mesma resposta de credenciais inválidas', async () => {
    await expect(
      new Login(kit).execute({ email: EMAIL, password: 'qualquer123' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('senha fraca não consome o link', async () => {
    await expect(accept.execute({ token, password: 'curta' })).rejects.toMatchObject({
      code: 'WEAK_PASSWORD',
    });
    await expect(info.execute({ token })).resolves.toBeDefined();
  });

  it('link com mais de 72 h é recusado', async () => {
    kit.clock.advance(72 * 3_600_000 + 1000);
    await expect(info.execute({ token })).rejects.toMatchObject(invalid);
    await expect(accept.execute({ token, password: 'segredo123' })).rejects.toMatchObject(invalid);
  });

  it('reenvio invalida o link anterior', async () => {
    await send.execute({ userId: 'user-carlos' });
    const novo = kit.mail.tokenFor(EMAIL)!;
    expect(novo).not.toBe(token);
    await expect(info.execute({ token })).rejects.toMatchObject(invalid);
    await expect(info.execute({ token: novo })).resolves.toBeDefined();
  });

  it('link de outro tipo, inexistente ou de motorista removido é recusado', async () => {
    await expect(info.execute({ token: 'nao-existe' })).rejects.toMatchObject(invalid);
    kit.users.users.delete('user-carlos');
    await expect(info.execute({ token })).rejects.toMatchObject(invalid);
  });
});
