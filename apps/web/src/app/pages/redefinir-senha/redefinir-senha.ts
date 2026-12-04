import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Router, RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { codigoDoErro, mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { senhaForteValidator, senhasIguaisValidator } from '../../validators/senha-forte.validator';

@Component({
  selector: 'app-redefinir-senha',
  imports: [ReactiveFormsModule, RouterLink, MatCardModule, MatButtonModule, CampoSenha],
  templateUrl: './redefinir-senha.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RedefinirSenha {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Vem da query `?token=`. */
  readonly token = input<string>();

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('senha', 'confirmacao') },
  );
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly linkInvalido = signal(false);

  async enviar(): Promise<void> {
    const token = this.token();
    if (!token) {
      this.linkInvalido.set(true);
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    try {
      await this.auth.redefinirSenha(token, this.form.getRawValue().senha);
      await this.router.navigateByUrl('/login');
    } catch (e) {
      if (codigoDoErro(e) === 'INVALID_TOKEN') this.linkInvalido.set(true);
      else this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
