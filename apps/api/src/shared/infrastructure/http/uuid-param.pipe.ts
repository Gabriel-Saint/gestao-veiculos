import type { PipeTransform } from '@nestjs/common';
import type { DomainError } from '../../domain/domain-error.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Valida um id de rota como UUID. Id malformado vira o mesmo erro de "não encontrado" do recurso,
 * para a resposta não diferenciar id inválido de recurso inexistente.
 * Use com `new UuidParamPipe(Erros.naoEncontrado)` no `@Param`.
 */
export class UuidParamPipe implements PipeTransform<string, string> {
  constructor(private readonly notFound: () => DomainError) {}

  transform(value: string): string {
    if (!UUID.test(value)) throw this.notFound();
    return value.toLowerCase();
  }
}
