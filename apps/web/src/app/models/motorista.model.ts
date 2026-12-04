/** Tipos do contrato `specs/004-motoristas/contracts/drivers-api.md`. */
export type SituacaoMotorista = 'PENDING' | 'ACTIVE';

export interface Vencimento {
  dueDate: string;
  status: 'OK' | 'DUE_SOON' | 'OVERDUE';
  /** > 0 faltam, 0 hoje, < 0 venceu há |days| dias. */
  days: number;
}

export interface Motorista {
  id: string;
  name: string;
  email: string;
  status: SituacaoMotorista;
  cnh: { number: string } & Vencimento;
  vehicles: { id: string; plate: string; plateDisplay: string; model: string }[];
}

export interface NovoMotorista {
  name: string;
  email: string;
  cnhNumber: string;
  cnhDue: string;
  vehicleIds: string[];
}

export type MotoristaEntrada = Omit<NovoMotorista, 'email'>;

export interface InfoConvite {
  name: string;
  fleetName: string;
}
