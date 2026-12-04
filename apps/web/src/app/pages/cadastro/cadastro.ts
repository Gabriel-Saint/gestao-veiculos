import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, type ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { senhaForteValidator } from '../../validators/senha-forte.validator';

const semSoEspacos: ValidatorFn = (c) =>
  typeof c.value === 'string' && c.value.length > 0 && !c.value.trim() ? { required: true } : null;

@Component({
  selector: 'app-cadastro',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    CampoSenha,
  ],
  templateUrl: './cadastro.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cadastro {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100), semSoEspacos]],
    fleetName: ['', [Validators.required, Validators.maxLength(100), semSoEspacos]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, senhaForteValidator]],
  });
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly enviadoPara = signal<string | null>(null);

  async enviar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, fleetName, email, senha } = this.form.getRawValue();
    this.enviando.set(true);
    this.erro.set(null);
    try {
      await this.auth.cadastrar({
        name: name.trim(),
        fleetName: fleetName.trim(),
        email,
        password: senha,
      });
      this.enviadoPara.set(email);
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
