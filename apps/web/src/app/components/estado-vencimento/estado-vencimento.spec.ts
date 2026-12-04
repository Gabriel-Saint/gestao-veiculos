import { TestBed } from '@angular/core/testing';
import { EstadoVencimento, textoDoEstado } from './estado-vencimento';

describe('EstadoVencimento', () => {
  it.each([
    [{ status: 'OVERDUE', days: -1 }, 'venceu há 1 dia'],
    [{ status: 'OVERDUE', days: -5 }, 'venceu há 5 dias'],
    [{ status: 'DUE_SOON', days: 0 }, 'vence hoje'],
    [{ status: 'DUE_SOON', days: 10 }, 'vence em 10 dias'],
    [{ status: 'OK', days: 40 }, 'em dia'],
    [{ status: 'NOT_SET', days: null }, 'não informado'],
  ] as const)('%o → %s', (estado, texto) => {
    expect(textoDoEstado(estado)).toBe(texto);
  });

  it('mostra rótulo, cor do estado e a data no título', async () => {
    const fixture = TestBed.createComponent(EstadoVencimento);
    fixture.componentRef.setInput('estado', {
      status: 'OVERDUE',
      days: -1,
      dueDate: '2026-12-03',
    });
    fixture.componentRef.setInput('rotulo', 'CNH');
    await fixture.whenStable();
    const chip: HTMLElement = fixture.nativeElement.querySelector('span');
    expect(chip.textContent).toContain('CNH');
    expect(chip.textContent).toContain('venceu há 1 dia');
    expect(chip.classList).toContain('OVERDUE');
    expect(chip.title).toBe('CNH: 03/12/2026');
  });
});
