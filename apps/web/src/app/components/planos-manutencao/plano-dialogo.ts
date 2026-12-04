import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { DecimalPipe } from '@angular/common';
import {
  NOME_MANUTENCAO,
  type PlanoManutencao,
  type TipoManutencao,
  TIPOS_MANUTENCAO,
} from '../../models/manutencao.model';
import { mensagemDoErro } from '../../services/api-erro';
import { ManutencaoService } from '../../services/manutencao.service';

/** Hoje (AAAA-MM-DD) no fuso de Brasília, como a API entende "hoje". */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
}

export type DadosPlano =
  | { modo: 'novo'; veiculoId: string; kmAtual: number; tiposUsados: TipoManutencao[] }
  | { modo: 'intervalo'; plano: PlanoManutencao }
  | { modo: 'execucao'; plano: PlanoManutencao; kmAtual: number };

const TITULO = {
  novo: 'Novo plano',
  intervalo: 'Alterar intervalo',
  execucao: 'Registrar execução',
};

/** Formulário em diálogo para criar plano, mudar o intervalo ou registrar execução. Fecha com `true` ao salvar. */
@Component({
  selector: 'app-plano-dialogo',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ titulo }}</h2>
    <form (submit)="$event.preventDefault(); salvar()" novalidate>
      <mat-dialog-content class="campos">
        @if (dados.modo === 'novo') {
          <mat-form-field appearance="outline">
            <mat-label>Tipo</mat-label>
            <mat-select [formControl]="form.controls.tipo">
              @for (t of tipos; track t) {
                <mat-option [value]="t">{{ nomes[t] }}</mat-option>
              }
            </mat-select>
            @if (form.controls.tipo.hasError('required')) {
              <mat-error>Escolha o tipo</mat-error>
            }
          </mat-form-field>
        }
        @if (dados.modo !== 'execucao') {
          <mat-form-field appearance="outline">
            <mat-label>A cada</mat-label>
            <input matInput type="number" [formControl]="form.controls.intervalo" step="500" />
            <span matTextSuffix>km</span>
            @if (form.controls.intervalo.invalid) {
              <mat-error>Entre 500 e 200.000 km</mat-error>
            }
          </mat-form-field>
        }
        @if (dados.modo !== 'intervalo') {
          <mat-form-field appearance="outline">
            <mat-label>{{ dados.modo === 'novo' ? 'Última execução aos' : 'Feita aos' }}</mat-label>
            <input
              matInput
              type="number"
              [formControl]="form.controls.km"
              [min]="kmMinimo"
              [max]="kmMaximo"
              step="1"
            />
            <span matTextSuffix>km</span>
            <mat-hint>Entre {{ kmMinimo | number }} e {{ kmMaximo | number }} km</mat-hint>
            @if (form.controls.km.invalid) {
              <mat-error>Entre {{ kmMinimo | number }} e {{ kmMaximo | number }} km</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Data</mat-label>
            <input matInput type="date" [formControl]="form.controls.data" [max]="hoje" />
            @if (form.controls.data.invalid) {
              <mat-error>A data não pode ser no futuro</mat-error>
            }
          </mat-form-field>
        }
        @if (erro(); as mensagem) {
          <p class="erro" role="alert">{{ mensagem }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" [mat-dialog-close]="false">Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="salvando()">Salvar</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .campos {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: min(360px, 80vw);
    }
    .erro {
      color: var(--mat-sys-error);
      margin: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanoDialogo {
  protected readonly dados = inject<DadosPlano>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<PlanoDialogo, boolean>>(MatDialogRef);
  private readonly servico = inject(ManutencaoService);

  protected readonly titulo = TITULO[this.dados.modo];
  protected readonly nomes = NOME_MANUTENCAO;
  protected readonly tipos = TIPOS_MANUTENCAO.filter(
    (t) => this.dados.modo !== 'novo' || !this.dados.tiposUsados.includes(t),
  );
  protected readonly hoje = hojeEmBrasilia();
  protected readonly kmMinimo = this.dados.modo === 'execucao' ? this.dados.plano.lastDoneKm : 0;
  protected readonly kmMaximo = this.dados.modo === 'intervalo' ? 0 : this.dados.kmAtual;

  protected readonly form = new FormGroup({
    tipo: new FormControl<TipoManutencao | null>(
      this.dados.modo === 'novo' ? null : this.dados.plano.type,
      Validators.required,
    ),
    intervalo: new FormControl<number | null>(
      this.dados.modo === 'novo' ? null : this.dados.plano.intervalKm,
      [Validators.required, Validators.min(500), Validators.max(200_000)],
    ),
    km: new FormControl<number | null>(this.dados.modo === 'execucao' ? this.dados.kmAtual : null, [
      Validators.required,
      Validators.min(this.kmMinimo),
      Validators.max(this.kmMaximo),
    ]),
    data: new FormControl<string>(this.hoje, (c) =>
      c.value && c.value > this.hoje ? { futura: true } : null,
    ),
  });

  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  async salvar(): Promise<void> {
    const c = this.form.controls;
    const usados =
      this.dados.modo === 'novo'
        ? [c.tipo, c.intervalo, c.km, c.data]
        : this.dados.modo === 'intervalo'
          ? [c.intervalo]
          : [c.km, c.data];
    if (usados.some((x) => x.invalid)) {
      usados.forEach((x) => x.markAsTouched());
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const data = c.data.value || undefined;
      if (this.dados.modo === 'novo') {
        await this.servico.criar(this.dados.veiculoId, {
          type: c.tipo.value!,
          intervalKm: Number(c.intervalo.value),
          lastDoneKm: Number(c.km.value),
          lastDoneAt: data,
        });
      } else if (this.dados.modo === 'intervalo') {
        await this.servico.alterarIntervalo(this.dados.plano.id, Number(c.intervalo.value));
      } else {
        await this.servico.registrarExecucao(this.dados.plano.id, Number(c.km.value), data);
      }
      this.ref.close(true);
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.salvando.set(false);
    }
  }
}
