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
import {
  type AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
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
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { MotoristasService } from '../../services/motoristas.service';
import { VeiculosService } from '../../services/veiculos.service';

/** Mesma regra do domínio: 11 dígitos, ignorando pontos, hífens e espaços. */
export function cnhValidator(c: AbstractControl<string>): ValidationErrors | null {
  if (!c.value) return null;
  return /^\d{11}$/.test(c.value.replace(/\D/g, '')) ? null : { cnh: true };
}

@Component({
  selector: 'app-motorista-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  templateUrl: './motorista-form.html',
  styleUrl: './motorista-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MotoristaForm {
  private readonly servico = inject(MotoristasService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  /** Vem da rota `/motoristas/:id/editar`; ausente no convite. */
  readonly id = input<string>();

  protected readonly edicao = computed(() => !!this.id());
  protected readonly atual = this.servico.detalhe(() => this.id());
  protected readonly frota = inject(VeiculosService).lista();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    cnh: ['', [Validators.required, cnhValidator]],
    validade: ['', Validators.required],
  });
  protected readonly selecionados = signal<ReadonlySet<string>>(new Set());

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
    // No modo edição, preenche o formulário quando o motorista chega; o e-mail não muda.
    effect(() => {
      if (!this.atual.hasValue()) return;
      const m = this.atual.value();
      this.form.reset({ nome: m.name, email: m.email, cnh: m.cnh.number, validade: m.cnh.dueDate });
      this.form.controls.email.disable();
      this.selecionados.set(new Set(m.vehicles.map((v) => v.id)));
    });
  }

  protected alternar(id: string, marcado: boolean): void {
    const proximo = new Set(this.selecionados());
    if (marcado) proximo.add(id);
    else proximo.delete(id);
    this.selecionados.set(proximo);
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const f = this.form.getRawValue();
    const dados = {
      name: f.nome,
      cnhNumber: f.cnh,
      cnhDue: f.validade,
      vehicleIds: [...this.selecionados()],
    };
    this.enviando.set(true);
    this.erro.set(null);
    try {
      const id = this.id();
      if (id) {
        await this.servico.atualizar(id, dados);
        this.snackBar.open('Motorista atualizado', 'OK', { duration: 4000 });
      } else {
        await this.servico.convidar({ ...dados, email: f.email });
        this.snackBar.open(`Convite enviado para ${f.email.trim().toLowerCase()}`, 'OK', {
          duration: 5000,
        });
      }
      await this.router.navigateByUrl('/motoristas');
    } catch (e) {
      this.tratarErro(e);
    } finally {
      this.enviando.set(false);
    }
  }

  async reenviar(): Promise<void> {
    const id = this.id();
    if (!id) return;
    try {
      await this.servico.reenviarConvite(id);
      this.snackBar.open('Convite reenviado', 'OK', { duration: 4000 });
    } catch (e) {
      this.tratarErro(e);
    }
  }

  async remover(nome: string): Promise<void> {
    const id = this.id();
    if (!id) return;
    const confirmou = await firstValueFrom(
      this.dialog
        .open<ConfirmarExclusao, DadosExclusao, boolean>(ConfirmarExclusao, {
          data: {
            titulo: 'Remover motorista',
            mensagem: `Remover ${nome} da frota? Ele perde o acesso na hora; as leituras que registrou continuam no histórico.`,
            acao: 'Remover',
          },
        })
        .afterClosed(),
    );
    if (!confirmou) return;
    try {
      await this.servico.remover(id);
      this.snackBar.open(`${nome} removido da frota`, 'OK', { duration: 4000 });
      await this.router.navigateByUrl('/motoristas');
    } catch (e) {
      this.tratarErro(e);
    }
  }

  private tratarErro(e: unknown): void {
    const codigo = codigoDoErro(e);
    if (codigo === 'EMAIL_TAKEN') {
      this.form.controls.email.setErrors({ emUso: true });
      this.form.controls.email.markAsTouched();
    } else if (codigo === 'CNH_TAKEN') {
      this.form.controls.cnh.setErrors({ emUso: true });
      this.form.controls.cnh.markAsTouched();
    } else if (codigo === 'DRIVER_NOT_FOUND') {
      this.naoEncontradoAoSalvar.set(true);
    } else {
      this.erro.set(mensagemDoErro(e));
    }
  }
}
