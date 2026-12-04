import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NOME_DOCUMENTO, type EstadoDocumento as Estado } from '../../models/veiculo.model';

/** Texto do estado: "venceu há 1 dia", "vence hoje", "vence em 10 dias", "em dia", "não informado". */
export function textoDoEstado(e: Estado): string {
  switch (e.status) {
    case 'NOT_SET':
      return 'não informado';
    case 'OK':
      return 'em dia';
    case 'OVERDUE': {
      const n = Math.abs(e.days ?? 0);
      return `venceu há ${n} ${n === 1 ? 'dia' : 'dias'}`;
    }
    case 'DUE_SOON':
      if (e.days === 0) return 'vence hoje';
      return `vence em ${e.days} ${e.days === 1 ? 'dia' : 'dias'}`;
  }
}

/** Chip com a cor do estado de um documento. */
@Component({
  selector: 'app-estado-documento',
  template: `<span class="chip" [class]="classe()" [attr.title]="titulo()">
    @if (mostrarTipo()) {
      <strong>{{ nome() }}</strong> ·
    }
    {{ texto() }}
  </span>`,
  styles: `
    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
    }
    .OVERDUE {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .DUE_SOON {
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    .OK {
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
    }
    .NOT_SET {
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoDocumento {
  readonly estado = input.required<Estado>();
  readonly mostrarTipo = input(false);

  protected readonly nome = computed(() => NOME_DOCUMENTO[this.estado().type]);
  protected readonly texto = computed(() => textoDoEstado(this.estado()));
  protected readonly classe = computed(() => `chip ${this.estado().status}`);
  protected readonly titulo = computed(() => {
    const e = this.estado();
    return e.dueDate ? `${this.nome()}: ${e.dueDate.split('-').reverse().join('/')}` : this.nome();
  });
}
