import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LayoutPublico } from './layout-publico';

describe('LayoutPublico', () => {
  it('sem barra superior; painel da marca com frase de valor e benefícios; ícones ocultos', () => {
    TestBed.configureTestingModule({ imports: [LayoutPublico], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LayoutPublico);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('mat-toolbar')).toBeNull();
    expect(el.querySelector('.marca')?.textContent).toContain(
      'Controle documentos, manutenção e motoristas',
    );
    expect(el.querySelectorAll('.beneficios li')).toHaveLength(3);
    for (const icone of el.querySelectorAll('.material-symbols-outlined')) {
      expect(icone.getAttribute('aria-hidden')).toBe('true');
    }
    expect(el.querySelector('main router-outlet')).toBeTruthy();
  });
});
