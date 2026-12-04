export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#1d2433">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px">
    <tr><td style="padding:24px 32px;border-bottom:1px solid #e3e7ec"><strong style="font-size:18px">Gestão de Veículos</strong></td></tr>
    <tr><td style="padding:24px 32px;font-size:15px;line-height:1.5">${body}</td></tr>
    <tr><td style="padding:16px 32px;font-size:12px;color:#6b7686;border-top:1px solid #e3e7ec">E-mail automático, não responda.</td></tr>
  </table>
</body>
</html>`;
}

export function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="background:#2f5bd3;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;display:inline-block">${escapeHtml(label)}</a></p>
<p style="font-size:13px;color:#6b7686">Se o botão não funcionar, copie este endereço: <br>${escapeHtml(href)}</p>`;
}
