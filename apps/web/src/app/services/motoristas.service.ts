import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Motorista, MotoristaEntrada, NovoMotorista } from '../models/motorista.model';

const BASE = '/api/drivers';

@Injectable({ providedIn: 'root' })
export class MotoristasService {
  private readonly http = inject(HttpClient);

  /** Lista da frota. Chame no contexto de injeção do componente. */
  lista() {
    return httpResource<Motorista[]>(() => BASE);
  }

  /** Detalhe que recarrega quando o id muda. Chame no contexto de injeção do componente. */
  detalhe(id: () => string | undefined) {
    return httpResource<Motorista>(() => {
      const atual = id();
      return atual ? `${BASE}/${atual}` : undefined;
    });
  }

  convidar(dados: NovoMotorista): Promise<Motorista> {
    return firstValueFrom(this.http.post<Motorista>(BASE, dados));
  }

  atualizar(id: string, dados: MotoristaEntrada): Promise<Motorista> {
    return firstValueFrom(this.http.patch<Motorista>(`${BASE}/${id}`, dados));
  }

  remover(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${BASE}/${id}`));
  }

  reenviarConvite(id: string): Promise<void> {
    return firstValueFrom(this.http.post<void>(`${BASE}/${id}/invite`, {}));
  }
}
