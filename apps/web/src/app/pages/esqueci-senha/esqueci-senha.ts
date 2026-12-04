import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-esqueci-senha',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './esqueci-senha.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EsqueciSenha {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly email = this.form.controls.email;
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  /** Mensagem fixa da API: não revela se o e-mail existe. */
  protected readonly enviado = signal<string | null>(null);

  async enviar(): Promise<void> {
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    try {
      this.enviado.set((await this.auth.esqueciSenha(this.email.value)).message);
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
