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
  invalidDriverName: () =>
    new DomainError('INVALID_NAME', 'O nome precisa ter de 1 a 100 caracteres', 'validation'),
  invalidCnh: () => new DomainError('INVALID_CNH', 'A CNH deve ter 11 dígitos', 'validation'),
  invalidCnhDue: () => new DomainError('INVALID_CNH_DUE', 'Validade da CNH inválida', 'validation'),
  emailTaken: () =>
    new DomainError('EMAIL_TAKEN', 'Já existe uma conta com este e-mail', 'conflict'),
  cnhTaken: () =>
    new DomainError('CNH_TAKEN', 'Já existe um motorista com esta CNH na sua frota', 'conflict'),
  driverNotFound: () =>
    new DomainError('DRIVER_NOT_FOUND', 'Motorista não encontrado', 'not_found'),
  driverAlreadyActive: () =>
    new DomainError('DRIVER_ALREADY_ACTIVE', 'Este motorista já aceitou o convite', 'conflict'),
  invalidInterval: () =>
    new DomainError(
      'INVALID_INTERVAL',
      'O intervalo deve ser entre 500 e 200.000 km',
      'validation',
    ),
  invalidDoneKm: (min: number, max: number) =>
    new DomainError(
      'INVALID_DONE_KM',
      `A quilometragem da execução deve ficar entre ${formatKm(min)} e ${formatKm(max)}`,
      'validation',
    ),
  invalidDoneDate: () =>
    new DomainError(
      'INVALID_DONE_DATE',
      'A data da execução deve ser válida e não pode ser no futuro',
      'validation',
    ),
  planTypeTaken: (name: string) =>
    new DomainError(
      'PLAN_TYPE_TAKEN',
      `Este veículo já tem um plano de ${name.toLowerCase()}`,
      'conflict',
    ),
  planNotFound: () =>
    new DomainError('PLAN_NOT_FOUND', 'Plano de manutenção não encontrado', 'not_found'),
  sessionEnded: () =>
    new DomainError('SESSION_ENDED', 'Sessão expirada. Entre de novo.', 'unauthorized'),
};
