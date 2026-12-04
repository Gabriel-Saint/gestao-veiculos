import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';
import type { Saude } from '../models/saude.model';

@Injectable({ providedIn: 'root' })
export class SaudeService {
  readonly recurso = httpResource<Saude>(() => '/api/health');

  /** Estado do banco, inclusive quando a API responde 503 com o corpo `degraded`. */
  readonly saude = computed<Saude | null>(() => {
    if (this.recurso.hasValue()) return this.recurso.value();
    const erro = this.recurso.error();
    if (erro instanceof HttpErrorResponse && erro.status === 503) return erro.error as Saude;
    return null;
  });

  readonly carregando = this.recurso.isLoading;
}
