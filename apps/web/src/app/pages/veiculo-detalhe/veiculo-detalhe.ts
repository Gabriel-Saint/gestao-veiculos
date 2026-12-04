import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ConfirmarExclusao,
  type DadosExclusao,
} from '../../components/confirmar-exclusao/confirmar-exclusao';
import { EstadoDocumento } from '../../components/estado-documento/estado-documento';
import { PlanosManutencao } from '../../components/planos-manutencao/planos-manutencao';
import { type Leitura, NOME_DOCUMENTO } from '../../models/veiculo.model';
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { VeiculosService } from '../../services/veiculos.service';

@Component({
  selector: 'app-veiculo-detalhe',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    EstadoDocumento,
    PlanosManutencao,
  ],
  templateUrl: './veiculo-detalhe.html',
  styleUrl: './veiculo-detalhe.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VeiculoDetalhe {
  private readonly servico = inject(VeiculosService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  /** Vem da rota `/veiculos/:id` (dono) ou `/meus-veiculos/:id` (motorista). */
  readonly id = input.required<string>();

  /** O motorista só vê dados, km e histórico; editar, excluir, vencimentos e motoristas são do dono. */
  private readonly auth = inject(AuthService);
  protected readonly dono = computed(() => this.auth.papel() === 'OWNER');
  protected readonly lista = computed(() => (this.dono() ? '/veiculos' : '/meus-veiculos'));

  protected readonly veiculo = this.servico.detalhe(() => this.id());
  protected readonly nomeDocumento = NOME_DOCUMENTO;

  /** Histórico: a 1ª página vem no detalhe; "Ver mais" acrescenta as seguintes. */
  protected readonly leituras = linkedSignal<Leitura[]>(() =>
    this.veiculo.hasValue() ? this.veiculo.value().readings.items : [],
  );
  protected readonly proximo = linkedSignal<number | null>(() =>
    this.veiculo.hasValue() ? this.veiculo.value().readings.nextBeforeKm : null,
  );
  protected readonly minimo = computed(() =>
    this.veiculo.hasValue() ? this.veiculo.value().currentKm + 1 : 0,
  );

  protected readonly km = new FormControl<number | null>(null, Validators.required);
  protected readonly registrando = signal(false);
  protected readonly erroLeitura = signal<string | null>(null);
  protected readonly carregandoMais = signal(false);
  private readonly removido = signal(false);

  protected readonly naoEncontrado = computed(() => {
    const e = this.veiculo.error();
    return this.removido() || (e instanceof HttpErrorResponse && e.status === 404);
  });
  protected readonly erro = computed(() => {
    const e = this.veiculo.error();
    return e && !this.naoEncontrado() ? mensagemDoErro(e) : null;
  });

  async registrarLeitura(): Promise<void> {
    const km = this.km.value;
    if (km === null || this.km.invalid) {
      this.km.markAsTouched();
      return;
    }
    this.registrando.set(true);
    this.erroLeitura.set(null);
    try {
      await this.servico.registrarLeitura(this.id(), Number(km));
      this.km.reset();
      this.veiculo.reload();
      this.snackBar.open('Leitura registrada', 'OK', { duration: 3000 });
    } catch (e) {
      if (codigoDoErro(e) === 'VEHICLE_NOT_FOUND') this.removido.set(true);
      else this.erroLeitura.set(mensagemDoErro(e));
    } finally {
      this.registrando.set(false);
    }
  }

  async verMais(): Promise<void> {
    const antes = this.proximo();
    if (antes === null) return;
    this.carregandoMais.set(true);
    try {
      const pagina = await this.servico.maisLeituras(this.id(), antes);
      this.leituras.update((atuais) => [...atuais, ...pagina.items]);
      this.proximo.set(pagina.nextBeforeKm);
    } finally {
      this.carregandoMais.set(false);
    }
  }

  async excluir(placa: string): Promise<void> {
    const confirmou = await firstValueFrom(
      this.dialog
        .open<ConfirmarExclusao, DadosExclusao, boolean>(ConfirmarExclusao, { data: { placa } })
        .afterClosed(),
    );
    if (!confirmou) return;
    try {
      await this.servico.excluir(this.id());
      this.snackBar.open(`Veículo ${placa} excluído`, 'OK', { duration: 4000 });
      await this.router.navigateByUrl('/veiculos');
    } catch (e) {
      if (codigoDoErro(e) === 'VEHICLE_NOT_FOUND') this.removido.set(true);
      else this.snackBar.open(mensagemDoErro(e), 'OK', { duration: 5000 });
    }
  }
}
