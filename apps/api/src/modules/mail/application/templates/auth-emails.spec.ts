import {
  accountExistsMail,
  confirmEmailMail,
  driverInviteMail,
  passwordChangedMail,
  resetPasswordMail,
} from './auth-emails.js';

describe('e-mails de autenticação', () => {
  const link = 'http://localhost:4200/x?token=abc_123-XYZ';

  it.each([
    ['Confirme seu e-mail', confirmEmailMail({ to: 'a@b.com', name: 'Ana', link })],
    ['Redefinir senha', resetPasswordMail({ to: 'a@b.com', name: 'Ana', link })],
  ])('"%s" leva o link no HTML e no texto', (subject, msg) => {
    expect(msg.subject).toBe(subject);
    expect(msg.text).toContain(link);
    expect(msg.html).toContain('token=abc_123-XYZ');
  });

  it('"Você já tem uma conta" aponta para login e redefinição', () => {
    const msg = accountExistsMail({
      to: 'a@b.com',
      name: 'Ana',
      loginLink: 'http://x/login',
      resetLink: 'http://x/esqueci-senha',
    });
    expect(msg.subject).toBe('Você já tem uma conta');
    expect(msg.text).toContain('http://x/login');
    expect(msg.text).toContain('http://x/esqueci-senha');
  });

  it('"Sua senha foi alterada" não tem link de ação e escapa o nome', () => {
    const msg = passwordChangedMail({ to: 'a@b.com', name: '<b>Ana</b>' });
    expect(msg.subject).toBe('Sua senha foi alterada');
    expect(msg.html).not.toContain('<a ');
    expect(msg.html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
  });

  it('"Convite de motorista" leva frota, link e validade de 72 horas', () => {
    const msg = driverInviteMail({ to: 'c@b.com', name: 'Carlos', fleetName: 'Frota <Ana>', link });
    expect(msg.subject).toBe('Convite de motorista');
    expect(msg.text).toContain(link);
    expect(msg.text).toContain('72 horas');
    expect(msg.html).toContain('Frota &lt;Ana&gt;');
  });
});
