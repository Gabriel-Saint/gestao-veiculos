import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { NovoPlano, PlanoManutencao } from '../models/manutencao.model';

const PLANOS = '/api/maintenance-plans';

@Injectable({ providedIn: 'root' })
export class ManutencaoService {
  private readonly http = inject(HttpClient);

  planos(veiculoId: string): Promise<PlanoManutencao[]> {
    return firstValueFrom(
      this.http.get<PlanoManutencao[]>(`/api/vehicles/${veiculoId}/maintenance-plans`),
    );
  }

  criar(veiculoId: string, dados: NovoPlano): Promise<PlanoManutencao> {
    return firstValueFrom(
      this.http.post<PlanoManutencao>(`/api/vehicles/${veiculoId}/maintenance-plans`, dados),
    );
  }

  alterarIntervalo(id: string, intervalKm: number): Promise<PlanoManutencao> {
    return firstValueFrom(this.http.patch<PlanoManutencao>(`${PLANOS}/${id}`, { intervalKm }));
  }

  excluir(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${PLANOS}/${id}`));
  }

  registrarExecucao(id: string, km: number, date?: string): Promise<PlanoManutencao> {
    return firstValueFrom(
      this.http.post<PlanoManutencao>(`${PLANOS}/${id}/done`, date ? { km, date } : { km }),
    );
  }
}
