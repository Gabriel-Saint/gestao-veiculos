import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

interface Mensagem {
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  cadastrar(dados: { name: string; email: string; password: string }): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/register', dados));
  }

  confirmarEmail(token: string): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/confirm-email', { token }));
  }

  reenviarConfirmacao(email: string): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/resend-confirmation', { email }));
  }
}
