import { DomainError } from '../../../shared/domain/domain-error.js';

export const formatKm = (km: number) => `${km.toLocaleString('pt-BR')} km`;

export const FleetErrors = {
  invalidPlate: () =>
    new DomainError(
      'INVALID_PLATE',
      'Placa inválida. Use o formato ABC1D23 ou ABC-1234',
      'validation',
    ),
  invalidModel: () =>
    new DomainError('INVALID_MODEL', 'Informe o modelo (até 100 caracteres)', 'validation'),
  invalidYear: (max: number) =>
    new DomainError('INVALID_YEAR', `Ano deve estar entre 1950 e ${max}`, 'validation'),
  invalidKm: () =>
    new DomainError(
      'INVALID_KM',
      'Quilometragem deve ser um número inteiro entre 0 e 9.999.999',
      'validation',
    ),
  invalidDueDate: () =>
    new DomainError('INVALID_DUE_DATE', 'Data de vencimento inválida', 'validation'),
  plateTaken: () =>
    new DomainError('PLATE_TAKEN', 'Já existe um veículo com esta placa na sua frota', 'conflict'),
  kmNotIncreasing: (currentKm: number) =>
    new DomainError(
      'KM_NOT_INCREASING',
      `A quilometragem deve ser maior que a atual (${formatKm(currentKm)})`,
      'unprocessable',
    ),
  vehicleNotFound: () =>
    new DomainError('VEHICLE_NOT_FOUND', 'Veículo não encontrado', 'not_found'),
};
