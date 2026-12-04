import { alertsSummaryMail } from './alerts-email.js';

describe('alertsSummaryMail', () => {
  const msg = alertsSummaryMail({
    to: 'ana@exemplo.com',
    name: 'Ana',
    fleetName: 'Frota <da> Ana',
    link: 'http://localhost:4200/painel',
    alerts: [
      { kind: 'MAINTENANCE', title: 'Troca de óleo · ABC1D23', detail: 'atrasada há 100 km' },
      { kind: 'DOCUMENT', title: 'Seguro · ABC1D23', detail: 'vence em 10 dias (14/12/2026)' },
    ],
  });

  it('assunto, destinatário e link do painel', () => {
    expect(msg).toMatchObject({ to: 'ana@exemplo.com', subject: 'Resumo de alertas' });
    expect(msg.html).toContain('Abrir painel');
    expect(msg.html).toContain('http://localhost:4200/painel');
    expect(msg.text).toContain('http://localhost:4200/painel');
  });

  it('agrupa na ordem Documentos, CNH, Manutenção, só com os grupos que têm itens', () => {
    expect(msg.text).toContain(
      'Documentos\n- Seguro · ABC1D23 — vence em 10 dias (14/12/2026)\n\nManutenção\n- Troca de óleo · ABC1D23 — atrasada há 100 km',
    );
    expect(msg.text).not.toContain('CNH');
    expect(msg.html.indexOf('Documentos')).toBeLessThan(msg.html.indexOf('Manutenção'));
  });

  it('escapa o HTML', () => {
    expect(msg.html).toContain('Frota &lt;da&gt; Ana');
    expect(msg.html).not.toContain('<da>');
  });
});
