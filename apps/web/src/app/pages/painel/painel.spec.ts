import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { EstadoDocumento, VeiculoResumo } from '../../models/veiculo.model';
import { Painel } from './painel';

const veiculo = (attention: EstadoDocumento | null): VeiculoResumo => ({
  id: crypto.randomUUID(),
  plate: 'ABC1D23',
  plateDisplay: 'ABC1D23',
  model: 'X',
  year: 2022,
  currentKm: 0,
  documents: [],
  attention,
});

describe('Painel', () => {
  it('resume veículos e motoristas: total, vencidos e vencendo', async () => {
    TestBed.configureTestingModule({
      imports: [Painel],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const api = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Painel);
    TestBed.tick();
    api
      .expectOne('/api/vehicles')
      .flush([
        veiculo(null),
        veiculo({ type: 'IPVA', dueDate: '2026-12-03', status: 'OVERDUE', days: -1 }),
        veiculo({ type: 'INSURANCE', dueDate: '2026-12-14', status: 'DUE_SOON', days: 10 }),
        veiculo({ type: 'LICENSING', dueDate: '2026-12-20', status: 'DUE_SOON', days: 16 }),
      ]);
    const cnh = (status: string) => ({ number: '1', dueDate: '2027-01-01', status, days: 1 });
    api
      .expectOne('/api/drivers')
      .flush([{ cnh: cnh('OVERDUE') }, { cnh: cnh('DUE_SOON') }, { cnh: cnh('OK') }]);
    api.expectOne('/api/alerts').flush([
      {
        kind: 'DOCUMENT',
        severity: 'OVERDUE',
        title: 'IPVA · ABC1D23',
        detail: 'venceu há 1 dia (03/12/2026)',
        link: '/veiculos/v1',
      },
    ]);
    await fixture.whenStable();

    const numeros = [...fixture.nativeElement.querySelectorAll('dd')].map((d: Element) =>
      d.textContent?.trim(),
    );
    expect(numeros).toEqual(['4', '1', '2', '3', '1', '1']);
    const alertas = fixture.nativeElement.querySelector('.alertas') as HTMLElement;
    expect(alertas.textContent).toContain('Alertas');
    expect(alertas.textContent).toContain('IPVA · ABC1D23');
    expect(alertas.textContent).toContain('venceu há 1 dia');
    api.verify();
  });
});
