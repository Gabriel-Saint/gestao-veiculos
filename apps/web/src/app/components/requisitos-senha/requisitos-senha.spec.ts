import { TestBed } from '@angular/core/testing';
import { regrasDaSenha, RequisitosSenha } from './requisitos-senha';

describe('RequisitosSenha', () => {
  it.each([
    ['', [false, false, false]],
    ['abc', [false, true, false]],
    ['12345678', [true, false, true]],
    ['abcdefg1', [true, true, true]],
    ['çãoçãoç9', [true, true, true]],
  ])('"%s" → %o', (senha, esperado) => {
    expect(regrasDaSenha(senha).map((r) => r.ok)).toEqual(esperado);
  });

  it('marca os itens cumpridos ao vivo', () => {
    const fixture = TestBed.createComponent(RequisitosSenha);
    fixture.componentRef.setInput('senha', 'abc');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect([...el.querySelectorAll('li.ok')].map((li) => li.textContent)).toEqual([
      expect.stringContaining('Uma letra'),
    ]);
    expect(el.querySelector('ul')?.getAttribute('aria-live')).toBe('polite');

    fixture.componentRef.setInput('senha', 'abcdefg1');
    fixture.detectChanges();
    expect(el.querySelectorAll('li.ok')).toHaveLength(3);
  });
});
