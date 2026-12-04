import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { CampoPlaca } from '../../components/campo-placa/campo-placa';
import type { VeiculoEntrada } from '../../models/veiculo.model';
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { VeiculosService } from '../../services/veiculos.service';
import { placaValidator } from '../../validators/placa.validator';

const ANO_MAXIMO = new Date().getFullYear() + 1;

@Component({
  selector: 'app-veiculo-form',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    CampoPlaca,
  ],
  templateUrl: './veiculo-form.html',
  styleUrl: './veiculo-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VeiculoForm {
  private readonly servico = inject(VeiculosService);
  private readonly router = inject(Router);

  /** Vem da rota `/veiculos/:id/editar`; ausente no cadastro. */
  readonly id = input<string>();

  protected readonly edicao = computed(() => !!this.id());
  protected readonly atual = this.servico.detalhe(() => this.id());
  protected readonly anoMaximo = ANO_MAXIMO;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    placa: ['', [Validators.required, placaValidator]],
    modelo: ['', [Validators.required, Validators.maxLength(100)]],
    ano: [
      new Date().getFullYear(),
      [Validators.required, Validators.min(1950), Validators.max(ANO_MAXIMO)],
    ],
    km: [0, [Validators.required, Validators.min(0), Validators.max(9_999_999)]],
    licenciamento: [''],
    ipva: [''],
    seguro: [''],
  });

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  private readonly naoEncontradoAoSalvar = signal(false);
  protected readonly naoEncontrado = computed(
    () =>
      this.naoEncontradoAoSalvar() ||
      (this.atual.error() instanceof HttpErrorResponse &&
        (this.atual.error() as HttpErrorResponse).status === 404),
  );

  constructor() {
    // No modo edição, preenche o formulário quando o veículo chega.
    effect(() => {
      if (!this.atual.hasValue()) return;
      const v = this.atual.value();
      const [lic, ipva, seguro] = v.documents;
      this.form.reset({
        placa: v.plateDisplay,
        modelo: v.model,
        ano: v.year,
        km: v.currentKm,
        licenciamento: lic?.dueDate ?? '',
        ipva: ipva?.dueDate ?? '',
        seguro: seguro?.dueDate ?? '',
      });
    });
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const f = this.form.getRawValue();
    const dados: VeiculoEntrada = {
      plate: f.placa,
      model: f.modelo,
      year: Number(f.ano),
      licensingDue: f.licenciamento || null,
      ipvaDue: f.ipva || null,
      insuranceDue: f.seguro || null,
    };
    this.enviando.set(true);
    this.erro.set(null);
    try {
      const id = this.id();
      const salvo = id
        ? await this.servico.atualizar(id, dados)
        : await this.servico.criar({ ...dados, currentKm: Number(f.km) });
      await this.router.navigate(['/veiculos', salvo.id]);
    } catch (e) {
      const codigo = codigoDoErro(e);
      if (codigo === 'PLATE_TAKEN') {
        this.form.controls.placa.setErrors({ emUso: true });
        this.form.controls.placa.markAsTouched();
      } else if (codigo === 'VEHICLE_NOT_FOUND') {
        this.naoEncontradoAoSalvar.set(true);
      } else {
        this.erro.set(mensagemDoErro(e));
      }
    } finally {
      this.enviando.set(false);
    }
  }
}
