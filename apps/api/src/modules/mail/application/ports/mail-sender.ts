export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailSender {
  send(msg: MailMessage): Promise<void>;
}

export const MAIL_SENDER = Symbol('MailSender');
