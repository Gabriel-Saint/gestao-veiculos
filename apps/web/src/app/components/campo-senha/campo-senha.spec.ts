import { FormControl } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { senhaForteValidator } from '../../validators/senha-forte.validator';
import { CampoSenha } from './campo-senha';

describe('CampoSenha', () => {
  function render(rotulo: string, novaSenha = false) {
    const controle = new FormControl('', { nonNullable: true, validators: senhaForteValidator });
    const fixture = TestBed.createComponent(CampoSenha);
    fixture.componentRef.setInput('controle', controle);
    fixture.componentRef.setInput('rotulo', rotulo);
    fixture.componentRef.setInput('novaSenha', novaSenha);
    fixture.detectChanges();
    return { fixture, controle, el: fixture.nativeElement as HTMLElement };
  }

  it('botão do olho cita o campo e alterna Mostrar/Ocultar; ícone fica oculto ao leitor', () => {
    const { fixture, el } = render('Senha atual');
    const botao = el.querySelector('button')!;
    expect(botao.getAttribute('aria-label')).toBe('Mostrar senha atual');
    expect(botao.querySelector('.material-symbols-outlined')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    botao.click();
    fixture.detectChanges();
    expect(botao.getAttribute('aria-label')).toBe('Ocultar senha atual');
    expect(el.querySelector('input')?.type).toBe('text');
  });

  it('senha nova mostra a checklist acompanhando o que é digitado', async () => {
    const { fixture, controle, el } = render('Senha', true);
    controle.setValue('abcdefg1');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelectorAll('app-requisitos-senha li.ok')).toHaveLength(3);
  });

  it('sem novaSenha não há checklist', () => {
    expect(render('Senha').el.querySelector('app-requisitos-senha')).toBeNull();
  });
});
