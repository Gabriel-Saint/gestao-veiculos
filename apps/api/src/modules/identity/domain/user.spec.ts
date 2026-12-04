import { Email } from './email.js';
import { User } from './user.js';

const register = (name = '  Ana Souza ') =>
  User.registerOwner({
    id: 'u1',
    name,
    email: Email.create('ana@exemplo.com'),
    passwordHash: 'hash:segredo123',
    fleetId: 'f1',
  });

describe('User', () => {
  it('dono nasce OWNER e PENDING, com nome sem espaços nas pontas', () => {
    const u = register();
    expect(u.role).toBe('OWNER');
    expect(u.status).toBe('PENDING');
    expect(u.name).toBe('Ana Souza');
    expect(u.isActive).toBe(false);
  });

  it.each(['   ', 'x'.repeat(101)])('recusa nome %j', (name) => {
    expect(() => register(name)).toThrow(expect.objectContaining({ code: 'INVALID_NAME' }));
  });

  it('activate() é idempotente', () => {
    const u = register();
    u.activate();
    u.activate();
    expect(u.status).toBe('ACTIVE');
  });

  it('changePassword() troca o hash', () => {
    const u = register();
    u.changePassword('hash:nova123');
    expect(u.passwordHash).toBe('hash:nova123');
  });
});
