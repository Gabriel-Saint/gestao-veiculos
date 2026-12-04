import { HttpErrorResponse } from '@angular/common/http';
import type { ErroApi } from '../models/usuario.model';

/** Código de erro de domínio da API (ex.: INVALID_TOKEN), se houver. */
export function codigoDoErro(erro: unknown): string | undefined {
  // `resource()` embrulha erros que não são `Error` (como o HttpErrorResponse) num `cause`
  if (erro instanceof Error && erro.cause instanceof HttpErrorResponse) erro = erro.cause;
  return erro instanceof HttpErrorResponse ? (erro.error as ErroApi | null)?.code : undefined;
}

/** Mensagem pronta para mostrar ao usuário. */
export function mensagemDoErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) return 'Não foi possível falar com o servidor. Tente de novo.';
    const corpo = erro.error as ErroApi | null;
    if (corpo?.message)
      return Array.isArray(corpo.message) ? corpo.message.join('. ') : corpo.message;
  }
  return 'Algo deu errado. Tente de novo.';
}
