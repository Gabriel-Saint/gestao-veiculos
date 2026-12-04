import nodemailer, { type Transporter } from 'nodemailer';
import type { MailMessage, MailSender } from '../application/ports/mail-sender.js';

/** Nodemailer → Mailpit em localhost:1025 no desenvolvimento. Nada sai da máquina. */
export class SmtpMailSender implements MailSender {
  private readonly transporter: Transporter;

  constructor(
    private readonly from: string,
    host: string,
    port: number,
  ) {
    this.transporter = nodemailer.createTransport({ host, port, secure: false });
  }

  async send(msg: MailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, ...msg });
  }
}
