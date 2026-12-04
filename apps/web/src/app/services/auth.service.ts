import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { InfoConvite } from '../models/motorista.model';
import type { Papel, Sessao, Usuario } from '../models/usuario.model';

/** Tela inicial de cada papel. */
export function rotaInicial(papel: Papel | undefined): string {
  return papel === 'DRIVER' ? '/meus-veiculos' : '/painel';
}

interface Mensagem {
  message: string;
}

/**
 * Sessão do usuário. O access token fica só em memória; o refresh token vive no cookie httpOnly
 * que o navegador manda sozinho para `/api/auth/*`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _usuario = signal<Usuario | null>(null);
  private accessToken: string | null = null;
  private renovacao: Promise<void> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly logado = computed(() => this._usuario() !== null);
  readonly papel = computed(() => this._usuario()?.role);
  /** Para onde ir depois de entrar, conforme o papel. */
  readonly inicio = computed(() => rotaInicial(this.papel()));

  get token(): string | null {
    return this.accessToken;
  }

  cadastrar(dados: {
    name: string;
    fleetName?: string;
    email: string;
    password: string;
  }): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/register', dados));
  }

  confirmarEmail(token: string): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/confirm-email', { token }));
  }

  reenviarConfirmacao(email: string): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/resend-confirmation', { email }));
  }

  esqueciSenha(email: string): Promise<Mensagem> {
    return firstValueFrom(this.http.post<Mensagem>('/api/auth/forgot-password', { email }));
  }

  redefinirSenha(token: string, password: string): Promise<Mensagem> {
    return firstValueFrom(
      this.http.post<Mensagem>('/api/auth/reset-password', { token, password }),
    );
  }

  alterarSenha(currentPassword: string, newPassword: string): Promise<void> {
    return firstValueFrom(
      this.http.post<void>('/api/auth/change-password', { currentPassword, newPassword }),
    );
  }

  infoConvite(token: string): Promise<InfoConvite> {
    return firstValueFrom(this.http.post<InfoConvite>('/api/auth/invite-info', { token }));
  }

  /** Define a senha do motorista convidado e já abre a sessão. */
  async aceitarConvite(token: string, password: string): Promise<void> {
    this.iniciar(
      await firstValueFrom(this.http.post<Sessao>('/api/auth/accept-invite', { token, password })),
    );
  }

  async entrar(email: string, password: string): Promise<void> {
    this.iniciar(
      await firstValueFrom(this.http.post<Sessao>('/api/auth/login', { email, password })),
    );
  }

  /** Renova a sessão pelo cookie. Chamadas simultâneas compartilham a mesma requisição. */
  renovar(): Promise<void> {
    this.renovacao ??= firstValueFrom(this.http.post<Sessao>('/api/auth/refresh', {}))
      .then(
        (sessao) => this.iniciar(sessao),
        (erro: unknown) => {
          this.limpar();
          throw erro;
        },
      )
      .finally(() => (this.renovacao = null));
    return this.renovacao;
  }

  /** Usado na inicialização do app: recupera a sessão se o cookie ainda for válido. */
  async restaurarSessao(): Promise<void> {
    try {
      await this.renovar();
    } catch {
      // sem sessão: segue deslogado
    }
  }

  async sair(): Promise<void> {
    try {
      await firstValueFrom(this.http.post<void>('/api/auth/logout', {}));
    } catch {
      // mesmo com erro na API, a sessão local acaba
    }
    this.limpar();
    await this.router.navigateByUrl('/login');
  }

  /** Esquece a sessão local sem falar com a API. */
  limpar(): void {
    this.accessToken = null;
    this._usuario.set(null);
  }

  private iniciar(sessao: Sessao): void {
    this.accessToken = sessao.accessToken;
    this._usuario.set(sessao.user);
  }
}
