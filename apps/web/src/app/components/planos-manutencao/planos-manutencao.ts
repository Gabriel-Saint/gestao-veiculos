import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import {
  NOME_MANUTENCAO,
  type PlanoManutencao,
  textoDoPlano,
  TIPOS_MANUTENCAO,
} from '../../models/manutencao.model';
import { mensagemDoErro } from '../../services/api-erro';
import { ManutencaoService } from '../../services/manutencao.service';
import { ConfirmarExclusao, type DadosExclusao } from '../confirmar-exclusao/confirmar-exclusao';
import { type DadosPlano, PlanoDialogo } from './plano-dialogo';

/** Cartão "Manutenção" do detalhe do veículo (só o dono). Recarrega quando o km do veículo muda. */
@Component({
  selector: 'app-planos-manutencao',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatCardModule],
  template: `
    <mat-card appearance="outlined">
      <mat-card-header>
        <mat-card-title>Manutenção</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (planos.error()) {
          <p class="erro" role="alert">Não foi possível carregar os planos.</p>
        } @else {
          <ul class="planos">
            @for (p of planos.value() ?? []; track p.id) {
              <li>
                <div class="linha">
                  <strong>{{ nomes[p.type] }}</strong>
                  <span [class]="'chip ' + p.status">{{ texto(p) }}</span>
                </div>
                <div class="info">
                  a cada {{ p.intervalKm | number }} km · última em {{ p.lastDoneKm | number }} km
                  ({{ p.lastDoneAt | date: 'dd/MM/yyyy' : 'UTC' }}) · próxima aos
                  {{ p.nextKm | number }} km
                </div>
                <div class="acoes">
                  <button mat-button type="button" (click)="registrar(p)">
                    Registrar execução
                  </button>
                  <button mat-button type="button" (click)="alterar(p)">Alterar intervalo</button>
                  <button mat-button type="button" class="perigo" (click)="excluir(p)">
                    Excluir
                  </button>
                </div>
              </li>
            } @empty {
              @if (planos.hasValue()) {
                <p class="vazio">Nenhum plano de manutenção</p>
              }
            }
          </ul>
          @if (podeCriar()) {
            <button mat-stroked-button type="button" (click)="novo()">
              <span class="material-symbols-outlined" aria-hidden="true">add</span> Novo plano
            </button>
          }
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .planos {
      list-style: none;
      padding: 0;
      margin: 0 0 8px;
    }
    li {
      padding: 8px 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .linha {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .info {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
      margin-top: 4px;
    }
    .acoes {
      display: flex;
      flex-wrap: wrap;
      margin-left: -12px;
    }
    .perigo {
      color: var(--mat-sys-error);
    }
    .vazio {
      color: var(--mat-sys-on-surface-variant);
    }
    .erro {
      color: var(--mat-sys-error);
    }
    .chip {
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
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanosManutencao {
  private readonly servico = inject(ManutencaoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly veiculoId = input.required<string>();
  readonly kmAtual = input.required<number>();

  protected readonly nomes = NOME_MANUTENCAO;
  protected readonly texto = textoDoPlano;

  /** O km entra nos parâmetros só para recarregar a situação depois de uma leitura nova. */
  protected readonly planos = resource({
    params: () => ({ id: this.veiculoId(), km: this.kmAtual() }),
    loader: ({ params }) => this.servico.planos(params.id),
  });

  private readonly tiposUsados = computed(() => (this.planos.value() ?? []).map((p) => p.type));
  protected readonly podeCriar = computed(
    () => this.planos.hasValue() && this.tiposUsados().length < TIPOS_MANUTENCAO.length,
  );

  novo(): Promise<void> {
    return this.abrir({
      modo: 'novo',
      veiculoId: this.veiculoId(),
      kmAtual: this.kmAtual(),
      tiposUsados: this.tiposUsados(),
    });
  }

  alterar(plano: PlanoManutencao): Promise<void> {
    return this.abrir({ modo: 'intervalo', plano });
  }

  registrar(plano: PlanoManutencao): Promise<void> {
    return this.abrir({ modo: 'execucao', plano, kmAtual: this.kmAtual() });
  }

  async excluir(plano: PlanoManutencao): Promise<void> {
    const confirmou = await firstValueFrom(
      this.dialog
        .open<ConfirmarExclusao, DadosExclusao, boolean>(ConfirmarExclusao, {
          data: {
            titulo: 'Excluir plano',
            mensagem: `Excluir o plano de ${this.nomes[plano.type].toLowerCase()}?`,
          },
        })
        .afterClosed(),
    );
    if (!confirmou) return;
    try {
      await this.servico.excluir(plano.id);
      this.planos.reload();
      this.snackBar.open('Plano excluído', 'OK', { duration: 3000 });
    } catch (e) {
      this.snackBar.open(mensagemDoErro(e), 'OK', { duration: 5000 });
      this.planos.reload();
    }
  }

  private async abrir(data: DadosPlano): Promise<void> {
    const salvou = await firstValueFrom(
      this.dialog.open<PlanoDialogo, DadosPlano, boolean>(PlanoDialogo, { data }).afterClosed(),
    );
    if (!salvou) return;
    this.planos.reload();
    this.snackBar.open('Plano salvo', 'OK', { duration: 3000 });
  }
}
