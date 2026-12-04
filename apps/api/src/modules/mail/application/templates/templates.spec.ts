import { escapeHtml } from './layout.js';
import { testMail } from './test-mail.js';

describe('templates de e-mail', () => {
  it('testMail tem assunto, destinatário, HTML e texto', () => {
    const msg = testMail('eu@exemplo.com');

    expect(msg.to).toBe('eu@exemplo.com');
    expect(msg.subject).toBe('E-mail de teste');
    expect(msg.html).toContain('<!doctype html>');
    expect(msg.text.length).toBeGreaterThan(0);
  });

  it('escapeHtml neutraliza tags e aspas', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );
  });
});
