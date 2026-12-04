import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { placaValidator } from '../../validators/placa.validator';
import { CampoPlaca } from './campo-placa';

describe('CampoPlaca', () => {
  async function montar() {
    const controle = new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, placaValidator],
    });
    const fixture = TestBed.createComponent(CampoPlaca);
    fixture.componentRef.setInput('controle', controle);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const digitar = async (valor: string) => {
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, controle, input, digitar };
  }

  it('formata a placa antiga com hífen e maiúsculas enquanto digita', async () => {
    const { controle, input, digitar } = await montar();
    await digitar('abc1234');

    expect(controle.value).toBe('ABC-1234');
    expect(input.value).toBe('ABC-1234');
    expect(controle.valid).toBe(true);
  });

  it('mantém o Mercosul sem hífen', async () => {
    const { controle, digitar } = await montar();
    await digitar('abc1d23');

    expect(controle.value).toBe('ABC1D23');
  });

  it('mostra o erro de formato depois de tocado', async () => {
    const { fixture, controle, digitar } = await montar();
    await digitar('ab12');
    controle.markAsTouched();
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Placa inválida');
  });
});
