import type { MailMessage } from '../ports/mail-sender.js';
import { layout } from './layout.js';

export function testMail(to: string): MailMessage {
  const subject = 'E-mail de teste';
  return {
    to,
    subject,
    html: layout(subject, '<p>Se você está lendo isto, o envio de e-mail está funcionando.</p>'),
    text: 'Se você está lendo isto, o envio de e-mail está funcionando.\n',
  };
}
