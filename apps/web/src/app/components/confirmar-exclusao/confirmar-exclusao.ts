import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface DadosExclusao {
  placa: string;
}

/** Diálogo de confirmação. Fecha com `true` quando o usuário confirma. */
@Component({
  selector: 'app-confirmar-exclusao',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Excluir veículo</h2>
    <mat-dialog-content>
      Excluir o veículo <strong>{{ dados.placa }}</strong>? O histórico de leituras também será
      apagado.
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false">Cancelar</button>
      <button mat-flat-button type="button" class="perigo" [mat-dialog-close]="true">
        Excluir
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .perigo {
      --mat-button-filled-container-color: var(--mat-sys-error);
      --mat-button-filled-label-text-color: var(--mat-sys-on-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarExclusao {
  protected readonly dados = inject<DadosExclusao>(MAT_DIALOG_DATA);
}
