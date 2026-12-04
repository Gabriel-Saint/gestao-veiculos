import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Alerta } from '../../models/alerta.model';

const ICONE: Record<Alerta['kind'], string> = {
  DOCUMENT: 'description',
  CNH: 'badge',
  MAINTENANCE: 'build',
};

/** Lista de alertas abertos com chip de gravidade, título, detalhe e link. */
@Component({
  selector: 'app-lista-alertas',
  imports: [RouterLink],
  template: `
    <ul class="alertas">
      @for (a of alertas(); track a.kind + a.title) {
        <li>
          <span class="material-symbols-outlined icone" aria-hidden="true">{{
            icone[a.kind]
          }}</span>
          <a class="titulo" [routerLink]="a.link">{{ a.title }}</a>
          <span [class]="'chip ' + a.severity">{{ a.detail }}</span>
        </li>
      } @empty {
        <li class="vazio">Nenhum alerta. Tudo em dia.</li>
      }
    </ul>
  `,
  styles: `
    .alertas {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    li {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    li:last-child {
      border-bottom: none;
    }
    .vazio {
      display: block;
      color: var(--mat-sys-on-surface-variant);
    }
    .icone {
      color: var(--mat-sys-on-surface-variant);
    }
    .titulo {
      color: inherit;
      font-weight: 500;
    }
    .chip {
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
    }
    .OVERDUE {
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .DUE_SOON {
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
    }
    @media (max-width: 600px) {
      li {
        grid-template-columns: auto 1fr;
      }
      .chip {
        grid-column: 2;
        justify-self: start;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListaAlertas {
  readonly alertas = input.required<Alerta[]>();
  protected readonly icone = ICONE;
}
