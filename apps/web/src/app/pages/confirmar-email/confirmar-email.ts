import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { mensagemDoErro } from '../../services/api-erro';
import { AuthService } from '../../services/auth.service';

type Estado = 'pronto' | 'enviando' | 'confirmado' | 'erro' | 'reenviado';

/** Só o clique confirma: abrir o link não consome o token (spec, edge cases). */
@Component({
  selector: 'app-confirmar-email',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './confirmar-email.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarEmail {
  private readonly auth = inject(AuthService);

  /** Vem da query `?token=` (withComponentInputBinding). */
  readonly token = input<string>();

  protected readonly estado = signal<Estado>('pronto');
  protected readonly erro = signal<string | null>(null);
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });

  async confirmar(): Promise<void> {
    const token = this.token();
    if (!token) {
      this.falhar('Link sem token. Abra o link do e-mail de novo.');
      return;
    }
    this.estado.set('enviando');
    try {
      await this.auth.confirmarEmail(token);
      this.estado.set('confirmado');
    } catch (e) {
      this.falhar(mensagemDoErro(e));
    }
  }

  async reenviar(): Promise<void> {
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }
    await this.auth.reenviarConfirmacao(this.email.value).catch(() => undefined);
    this.estado.set('reenviado');
  }

  private falhar(mensagem: string): void {
    this.erro.set(mensagem);
    this.estado.set('erro');
  }
}
