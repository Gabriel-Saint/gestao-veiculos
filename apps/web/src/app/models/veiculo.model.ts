/** Tipos do contrato `specs/003-veiculos/contracts/vehicles-api.md`. */
export type TipoDocumento = 'LICENSING' | 'IPVA' | 'INSURANCE';
export type SituacaoDocumento = 'NOT_SET' | 'OK' | 'DUE_SOON' | 'OVERDUE';

export const NOME_DOCUMENTO: Record<TipoDocumento, string> = {
  LICENSING: 'Licenciamento',
  IPVA: 'IPVA',
  INSURANCE: 'Seguro',
};

export interface EstadoDocumento {
  type: TipoDocumento;
  dueDate: string | null;
  status: SituacaoDocumento;
  /** > 0 faltam, 0 hoje, < 0 venceu há |days| dias. */
  days: number | null;
}

export interface VeiculoResumo {
  id: string;
  plate: string;
  plateDisplay: string;
  model: string;
  year: number;
  currentKm: number;
  documents: EstadoDocumento[];
  attention: EstadoDocumento | null;
}

export interface Leitura {
  km: number;
  readAt: string;
  author: { id: string; name: string } | null;
}

export interface PaginaLeituras {
  items: Leitura[];
  nextBeforeKm: number | null;
}

export interface VeiculoDetalhe extends VeiculoResumo {
  createdAt: string;
  updatedAt: string;
  readings: PaginaLeituras;
  /** Motoristas atribuídos; só vem para o dono. */
  drivers?: { id: string; name: string }[];
}

export interface VeiculoEntrada {
  plate: string;
  model: string;
  year: number;
  licensingDue: string | null;
  ipvaDue: string | null;
  insuranceDue: string | null;
}

export type NovoVeiculo = VeiculoEntrada & { currentKm: number };
