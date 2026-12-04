export interface IdentityConfig {
  /** Endereço da interface, usado nos links dos e-mails. */
  appUrl: string;
  accessTtlSeconds: number;
  refreshDays: number;
}

export const IDENTITY_CONFIG = Symbol('IdentityConfig');
