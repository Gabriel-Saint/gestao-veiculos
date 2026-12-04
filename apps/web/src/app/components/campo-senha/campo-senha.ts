import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DICA_SENHA } from '../../validators/senha-forte.validator';

/** Campo de senha com botão mostrar/ocultar e mensagens da regra de senha forte. */
@Component({
  selector: 'app-campo-senha',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  templateUrl: './campo-senha.html',
  styles: ':host { display: block; } mat-form-field { width: 100%; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoSenha {
  readonly controle = input.required<FormControl<string>>();
  readonly rotulo = input('Senha');
  readonly autocomplete = input<'current-password' | 'new-password'>('new-password');
  readonly mostrarDica = input(true);

  protected readonly visivel = signal(false);
  protected readonly dica = DICA_SENHA;
}
