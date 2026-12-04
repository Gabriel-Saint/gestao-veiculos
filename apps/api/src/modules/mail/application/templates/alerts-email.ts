import type { MailMessage } from '../ports/mail-sender.js';
import { button, escapeHtml, layout } from './layout.js';

/** O que o e-mail precisa de cada alerta. */
export interface AlertItem {
  kind: 'DOCUMENT' | 'CNH' | 'MAINTENANCE';
  title: string;
  detail: string;
}

const GROUPS: { kind: AlertItem['kind']; label: string }[] = [
  { kind: 'DOCUMENT', label: 'Documentos' },
  { kind: 'CNH', label: 'CNH' },
  { kind: 'MAINTENANCE', label: 'Manutenção' },
];

/** "Resumo de alertas": grupos só com itens, cada item `title — detail`, botão para o painel. */
export function alertsSummaryMail({
  to,
  name,
  fleetName,
  alerts,
  link,
}: {
  to: string;
  name: string;
  fleetName: string;
  alerts: AlertItem[];
  link: string;
}): MailMessage {
  const subject = 'Resumo de alertas';
  const groups = GROUPS.map((g) => ({
    ...g,
    items: alerts.filter((a) => a.kind === g.kind),
  })).filter((g) => g.items.length > 0);

  const htmlGroups = groups
    .map(
      (g) =>
        `<h3 style="margin:20px 0 8px;font-size:16px">${escapeHtml(g.label)}</h3><ul style="margin:0;padding-left:20px">${g.items
          .map((a) => `<li><strong>${escapeHtml(a.title)}</strong> — ${escapeHtml(a.detail)}</li>`)
          .join('')}</ul>`,
    )
    .join('');
  const textGroups = groups
    .map((g) => `${g.label}\n${g.items.map((a) => `- ${a.title} — ${a.detail}`).join('\n')}`)
    .join('\n\n');

  return {
    to,
    subject,
    html: layout(
      subject,
      `<p>Olá, ${escapeHtml(name)}!</p><p>Estes itens da frota <strong>${escapeHtml(fleetName)}</strong> pedem atenção:</p>${htmlGroups}${button(link, 'Abrir painel')}`,
    ),
    text: `Olá, ${name}!\n\nEstes itens da frota ${fleetName} pedem atenção:\n\n${textGroups}\n\nAbrir painel: ${link}\n`,
  };
}
