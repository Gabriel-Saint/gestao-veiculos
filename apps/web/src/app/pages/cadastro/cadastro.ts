import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { senhaForteValidator, senhasIguaisValidator } from '../../validators/senha-forte.validator';

@Component({
  selector: 'app-cadastro',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    CampoSenha,
  ],
  templateUrl: './cadastro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cadastro {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, senhaForteValidator]],
      confirmacao: ['', Validators.required],
    },
    { validators: senhasIguaisValidator('senha', 'confirmacao') },
  );
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly enviadoPara = signal<string | null>(null);

  async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, email, senha } = this.form.getRawValue();
    this.enviando.set(true);
    this.erro.set(null);
    try {
      await this.auth.cadastrar({ name, email, password: senha });
      this.enviadoPara.set(email);
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
