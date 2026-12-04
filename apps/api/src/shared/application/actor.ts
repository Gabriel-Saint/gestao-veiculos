export type Role = 'OWNER' | 'DRIVER';

/** Quem chama um caso de uso. Vem sempre do access token, nunca do corpo da requisição. */
export interface Actor {
  userId: string;
  role: Role;
  fleetId: string;
  sessionId: string;
}
