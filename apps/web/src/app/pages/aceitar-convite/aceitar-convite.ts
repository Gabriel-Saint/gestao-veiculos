import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { senhaForteValidator, senhasIguaisValidator } from '../../validators/senha-forte.validator';

@Component({
  selector: 'app-aceitar-convite',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatProgressBarModule,
    CampoSenha,
  ],
  templateUrl: './aceitar-convite.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AceitarConvite {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Vem da query `?token=`. */
  readonly token = input<string>();

  protected readonly convite = resource({
    params: () => this.token(),
    loader: ({ params }) => this.auth.infoConvite(params),
  });
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('senha', 'confirmacao') },
  );
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  private readonly recusado = signal(false);
  /** Sem token, token recusado pela API ao abrir ou ao confirmar. */
  protected readonly linkInvalido = computed(
    () =>
      !this.token() || this.recusado() || codigoDoErro(this.convite.error()) === 'INVALID_TOKEN',
  );

  async enviar(): Promise<void> {
    const token = this.token();
    if (!token) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    try {
      await this.auth.aceitarConvite(token, this.form.getRawValue().senha);
      await this.router.navigateByUrl(this.auth.inicio());
    } catch (e) {
      if (codigoDoErro(e) === 'INVALID_TOKEN') this.recusado.set(true);
      else this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
