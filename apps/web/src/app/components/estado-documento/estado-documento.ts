import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NOME_DOCUMENTO, type EstadoDocumento as Estado } from '../../models/veiculo.model';
import { EstadoVencimento } from '../estado-vencimento/estado-vencimento';

export { textoDoEstado } from '../estado-vencimento/estado-vencimento';

/** Chip com a cor do estado de um documento do veículo. */
@Component({
  selector: 'app-estado-documento',
  imports: [EstadoVencimento],
  template: `<app-estado-vencimento [estado]="estado()" [rotulo]="rotulo()" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoDocumento {
  readonly estado = input.required<Estado>();
  readonly mostrarTipo = input(false);

  protected readonly rotulo = computed(() =>
    this.mostrarTipo() ? NOME_DOCUMENTO[this.estado().type] : undefined,
  );
}
