import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Alerta } from '../../models/alerta.model';
import { ListaAlertas } from './lista-alertas';

const alertas: Alerta[] = [
  {
    kind: 'MAINTENANCE',
    severity: 'OVERDUE',
    title: 'Troca de óleo · ABC1D23',
    detail: 'atrasada há 100 km (próxima aos 50.000 km)',
    link: '/veiculos/v1',
  },
  {
    kind: 'CNH',
    severity: 'DUE_SOON',
    title: 'CNH · Carlos',
    detail: 'vence em 20 dias (24/12/2026)',
    link: '/motoristas/d1/editar',
  },
];

describe('ListaAlertas', () => {
  function render(lista: Alerta[]) {
    TestBed.configureTestingModule({ imports: [ListaAlertas], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ListaAlertas);
    fixture.componentRef.setInput('alertas', lista);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra título com link, detalhe e chip de gravidade na ordem recebida', () => {
    const el = render(alertas);
    const links = [...el.querySelectorAll('a')];
    expect(links.map((a) => [a.textContent?.trim(), a.getAttribute('href')])).toEqual([
      ['Troca de óleo · ABC1D23', '/veiculos/v1'],
      ['CNH · Carlos', '/motoristas/d1/editar'],
    ]);
    expect(el.querySelector('.chip.OVERDUE')?.textContent).toContain('atrasada há 100 km');
    expect(el.querySelector('.chip.DUE_SOON')?.textContent).toContain('vence em 20 dias');
  });

  it('vazio: "Nenhum alerta. Tudo em dia."', () => {
    expect(render([]).textContent).toContain('Nenhum alerta. Tudo em dia.');
  });
});
