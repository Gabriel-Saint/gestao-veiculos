import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type {
  Leitura,
  NovoVeiculo,
  PaginaLeituras,
  VeiculoDetalhe,
  VeiculoEntrada,
  VeiculoResumo,
} from '../models/veiculo.model';

const BASE = '/api/vehicles';

@Injectable({ providedIn: 'root' })
export class VeiculosService {
  private readonly http = inject(HttpClient);

  /** Lista da frota. Chame no contexto de injeção do componente (campo da classe). */
  lista() {
    return httpResource<VeiculoResumo[]>(() => BASE);
  }

  /** Detalhe que recarrega quando o id muda. Chame no contexto de injeção do componente. */
  detalhe(id: () => string | undefined) {
    return httpResource<VeiculoDetalhe>(() => {
      const atual = id();
      return atual ? `${BASE}/${atual}` : undefined;
    });
  }

  criar(dados: NovoVeiculo): Promise<VeiculoDetalhe> {
    return firstValueFrom(this.http.post<VeiculoDetalhe>(BASE, dados));
  }

  atualizar(id: string, dados: VeiculoEntrada): Promise<VeiculoDetalhe> {
    return firstValueFrom(this.http.patch<VeiculoDetalhe>(`${BASE}/${id}`, dados));
  }

  excluir(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${BASE}/${id}`));
  }

  registrarLeitura(id: string, km: number): Promise<Leitura> {
    return firstValueFrom(this.http.post<Leitura>(`${BASE}/${id}/odometer`, { km }));
  }

  maisLeituras(id: string, beforeKm: number): Promise<PaginaLeituras> {
    return firstValueFrom(
      this.http.get<PaginaLeituras>(`${BASE}/${id}/odometer`, { params: { beforeKm } }),
    );
  }
}
