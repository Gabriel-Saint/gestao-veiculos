export type Papel = 'OWNER' | 'DRIVER';

export interface Usuario {
  id: string;
  name: string;
  email: string;
  role: Papel;
  fleet: { id: string; name: string };
}

export interface Sessao {
  accessToken: string;
  expiresIn: number;
  user: Usuario;
}

/** Corpo de erro da API (`DomainError` ou validação). */
export interface ErroApi {
  statusCode: number;
  code?: string;
  message: string | string[];
}
