import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { startWith, switchMap } from 'rxjs';
import { RequisitosSenha } from '../requisitos-senha/requisitos-senha';

/**
 * Campo de senha com botão mostrar/ocultar (rótulo com o nome do campo).
 * Com `novaSenha`, mostra a checklist ao vivo das regras no lugar das mensagens de erro.
 */
@Component({
  selector: 'app-campo-senha',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    RequisitosSenha,
  ],
  templateUrl: './campo-senha.html',
  styles: ':host { display: block; } mat-form-field { width: 100%; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoSenha {
  readonly controle = input.required<FormControl<string>>();
  readonly rotulo = input('Senha');
  readonly autocomplete = input<'current-password' | 'new-password'>('new-password');
  readonly novaSenha = input(false);

  protected readonly visivel = signal(false);
  protected readonly rotuloBotao = computed(
    () => `${this.visivel() ? 'Ocultar' : 'Mostrar'} ${this.rotulo().toLowerCase()}`,
  );
  protected readonly valor = toSignal(
    toObservable(this.controle).pipe(switchMap((c) => c.valueChanges.pipe(startWith(c.value)))),
    { initialValue: '' },
  );
}
