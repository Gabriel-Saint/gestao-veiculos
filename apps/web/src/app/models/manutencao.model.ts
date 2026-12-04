/** Tipos do contrato `specs/005-manutencao-alertas/contracts/maintenance-api.md`. */
export type TipoManutencao = 'OIL_CHANGE' | 'TIRES' | 'REVIEW';
export type SituacaoManutencao = 'OK' | 'DUE_SOON' | 'OVERDUE';

export const TIPOS_MANUTENCAO: readonly TipoManutencao[] = ['OIL_CHANGE', 'TIRES', 'REVIEW'];
export const NOME_MANUTENCAO: Record<TipoManutencao, string> = {
  OIL_CHANGE: 'Troca de óleo',
  TIRES: 'Pneus',
  REVIEW: 'Revisão',
};

export interface PlanoManutencao {
  id: string;
  vehicleId: string;
  type: TipoManutencao;
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt: string;
  nextKm: number;
  /** Negativo = passou da próxima. */
  remainingKm: number;
  status: SituacaoManutencao;
}

export interface NovoPlano {
  type: TipoManutencao;
  intervalKm: number;
  lastDoneKm: number;
  lastDoneAt?: string;
}

/** "faltam 400 km", "é agora" (0) ou "atrasada há 100 km". */
export function textoDoPlano(p: Pick<PlanoManutencao, 'remainingKm'>): string {
  const km = (n: number) => `${n.toLocaleString('pt-BR')} km`;
  if (p.remainingKm < 0) return `atrasada há ${km(-p.remainingKm)}`;
  if (p.remainingKm === 0) return 'é agora';
  return `faltam ${km(p.remainingKm)}`;
}
