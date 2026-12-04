import { TestBed } from '@angular/core/testing';
import type { EstadoDocumento as Estado } from '../../models/veiculo.model';
import { EstadoDocumento, textoDoEstado } from './estado-documento';

const estado = (over: Partial<Estado>): Estado => ({
  type: 'IPVA',
  dueDate: '2026-12-14',
  status: 'DUE_SOON',
  days: 10,
  ...over,
});

describe('textoDoEstado', () => {
  it.each([
    [estado({ status: 'OVERDUE', days: -1 }), 'venceu há 1 dia'],
    [estado({ status: 'OVERDUE', days: -5 }), 'venceu há 5 dias'],
    [estado({ status: 'DUE_SOON', days: 0 }), 'vence hoje'],
    [estado({ status: 'DUE_SOON', days: 1 }), 'vence em 1 dia'],
    [estado({ status: 'DUE_SOON', days: 10 }), 'vence em 10 dias'],
    [estado({ status: 'OK', days: 90 }), 'em dia'],
    [estado({ status: 'NOT_SET', dueDate: null, days: null }), 'não informado'],
  ])('%o → "%s"', (e, texto) => {
    expect(textoDoEstado(e)).toBe(texto);
  });
});

describe('EstadoDocumento', () => {
  it('mostra o nome do documento e usa a classe do estado', async () => {
    const fixture = TestBed.createComponent(EstadoDocumento);
    fixture.componentRef.setInput('estado', estado({ type: 'INSURANCE' }));
    fixture.componentRef.setInput('mostrarTipo', true);
    await fixture.whenStable();

    const chip: HTMLElement = fixture.nativeElement.querySelector('.chip');
    expect(chip.textContent).toContain('Seguro');
    expect(chip.textContent).toContain('vence em 10 dias');
    expect(chip.classList).toContain('DUE_SOON');
    expect(chip.title).toBe('Seguro: 14/12/2026');
  });
});
