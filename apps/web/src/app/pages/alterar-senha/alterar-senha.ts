import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { CampoSenha } from '../../components/campo-senha/campo-senha';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';
import { senhaForteValidator } from '../../validators/senha-forte.validator';

@Component({
  selector: 'app-alterar-senha',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatProgressSpinnerModule, CampoSenha],
  templateUrl: './alterar-senha.html',
  styles: ':host { display: flex; justify-content: center; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlterarSenha {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    atual: ['', Validators.required],
    nova: ['', [Validators.required, senhaForteValidator]],
  });
  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { atual, nova } = this.form.getRawValue();
    this.enviando.set(true);
    this.erro.set(null);
    try {
      await this.auth.alterarSenha(atual, nova);
      this.snackBar.open('Senha alterada. As outras sessões foram encerradas.', 'OK', {
        duration: 5000,
      });
      await this.router.navigateByUrl('/painel');
    } catch (e) {
      this.erro.set(mensagemDoErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
