import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';

/** Só aceita caminhos internos, para o `returnUrl` não virar redirecionamento aberto. */
function destinoSeguro(url: string | undefined, padrao: string): string {
  return url && url.startsWith('/') && !url.startsWith('//') ? url : padrao;
}

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    CampoSenha,
  ],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Vem da query string `?returnUrl=`. */
  readonly returnUrl = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly naoConfirmado = signal(false);
  protected readonly reenvio = signal<string | null>(null);

  async entrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, senha } = this.form.getRawValue();
    this.enviando.set(true);
    this.erro.set(null);
    this.naoConfirmado.set(false);
    this.reenvio.set(null);
    try {
      await this.auth.entrar(email, senha);
      await this.router.navigateByUrl(destinoSeguro(this.returnUrl(), this.auth.inicio()));
    } catch (e) {
      this.naoConfirmado.set(codigoDoErro(e) === 'EMAIL_NOT_CONFIRMED');
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }

  async reenviarConfirmacao(): Promise<void> {
    try {
      const { message } = await this.auth.reenviarConfirmacao(this.form.getRawValue().email);
      this.reenvio.set(message);
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    }
  }
}
