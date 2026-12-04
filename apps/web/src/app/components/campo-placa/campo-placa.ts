import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { formatarPlaca } from '../../pipes/placa.pipe';

/** Campo de placa que formata enquanto o usuário digita (ABC1D23 ou ABC-1234). */
@Component({
  selector: 'app-campo-placa',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline">
      <mat-label>Placa</mat-label>
      <input
        matInput
        [formControl]="controle()"
        (input)="formatar($event)"
        autocomplete="off"
        maxlength="8"
        placeholder="ABC1D23"
        aria-describedby="dica-placa"
      />
      <mat-hint id="dica-placa">Mercosul (ABC1D23) ou antiga (ABC-1234)</mat-hint>
      @if (controle().hasError('required')) {
        <mat-error>Informe a placa</mat-error>
      } @else if (controle().hasError('placa')) {
        <mat-error>Placa inválida. Use ABC1D23 ou ABC-1234</mat-error>
      } @else if (controle().hasError('emUso')) {
        <mat-error>Já existe um veículo com esta placa na sua frota</mat-error>
      }
    </mat-form-field>
  `,
  styles: ':host { display: block; } mat-form-field { width: 100%; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoPlaca {
  readonly controle = input.required<FormControl<string>>();

  protected formatar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const formatada = formatarPlaca(campo.value);
    if (formatada !== campo.value) this.controle().setValue(formatada);
  }
}
