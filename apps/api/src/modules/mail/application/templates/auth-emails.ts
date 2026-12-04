import type { MailMessage } from '../ports/mail-sender.js';
import { button, escapeHtml, layout } from './layout.js';

interface LinkMail {
  to: string;
  name: string;
  link: string;
}

export function confirmEmailMail({ to, name, link }: LinkMail): MailMessage {
  const subject = 'Confirme seu e-mail';
  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>Confirme seu e-mail para ativar sua conta. O link vale por 24 horas.</p>${button(link, 'Confirmar e-mail')}`,
    ),
    text: `Olá, ${name}!\n\nConfirme seu e-mail para ativar sua conta (válido por 24 horas):\n${link}\n`,
  };
}

export function accountExistsMail({
  to,
  name,
  loginLink,
  resetLink,
}: {
  to: string;
  name: string;
  loginLink: string;
  resetLink: string;
}): MailMessage {
  const subject = 'Você já tem uma conta';
  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>Alguém tentou criar uma conta com este e-mail, mas você já tem uma. Se foi você, é só entrar.</p>${button(loginLink, 'Entrar')}<p>Esqueceu a senha? <a href="${escapeHtml(resetLink)}">Redefina aqui</a>.</p>`,
    ),
    text: `Olá, ${name}!\n\nAlguém tentou criar uma conta com este e-mail, mas você já tem uma.\nEntrar: ${loginLink}\nEsqueceu a senha? ${resetLink}\n`,
  };
}

export function resetPasswordMail({ to, name, link }: LinkMail): MailMessage {
  const subject = 'Redefinir senha';
  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>Recebemos um pedido para redefinir sua senha. O link vale por 30 minutos e só pode ser usado uma vez.</p>${button(link, 'Redefinir senha')}<p>Se não foi você, ignore este e-mail.</p>`,
    ),
    text: `Olá, ${name}!\n\nPara redefinir sua senha, acesse (válido por 30 minutos, uso único):\n${link}\n\nSe não foi você, ignore este e-mail.\n`,
  };
}

export function passwordChangedMail({ to, name }: { to: string; name: string }): MailMessage {
  const subject = 'Sua senha foi alterada';
  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>A senha da sua conta acabou de ser alterada e as outras sessões foram encerradas.</p><p>Se não foi você, redefina a senha imediatamente pela opção "Esqueci minha senha".</p>`,
    ),
    text: `Olá, ${name}!\n\nA senha da sua conta acabou de ser alterada e as outras sessões foram encerradas.\nSe não foi você, redefina a senha imediatamente pela opção "Esqueci minha senha".\n`,
  };
}

export function driverInviteMail({
  to,
  name,
  fleetName,
  link,
}: LinkMail & { fleetName: string }): MailMessage {
  const subject = 'Convite de motorista';
  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>Você foi convidado para dirigir na frota <strong>${escapeHtml(fleetName)}</strong>. Defina sua senha para entrar; o link vale por 72 horas e só pode ser usado uma vez.</p>${button(link, 'Definir senha')}`,
    ),
    text: `Olá, ${name}!\n\nVocê foi convidado para dirigir na frota ${fleetName}.\nDefina sua senha para entrar (válido por 72 horas, uso único):\n${link}\n`,
  };
}
