export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailSender {
  /** `false` = não entregou (quem decora com retentativas informa a falha em vez de lançar). */
  send(msg: MailMessage): Promise<boolean | void>;
}

export const MAIL_SENDER = Symbol('MailSender');
