import { DomainError } from '../../../shared/domain/domain-error.js';

export const IdentityErrors = {
  invalidEmail: () => new DomainError('INVALID_EMAIL', 'E-mail inválido', 'validation'),
  invalidName: () =>
    new DomainError('INVALID_NAME', 'O nome precisa ter de 1 a 100 caracteres', 'validation'),
  invalidFleetName: () =>
    new DomainError(
      'INVALID_FLEET_NAME',
      'Informe o nome da empresa (até 100 caracteres)',
      'validation',
    ),
  weakPassword: (reason: string) =>
    new DomainError('WEAK_PASSWORD', `Senha fraca: ${reason}`, 'validation'),
  invalidToken: () =>
    new DomainError('INVALID_TOKEN', 'Link inválido ou expirado. Peça um novo.', 'validation'),
  invalidInvite: () =>
    new DomainError(
      'INVALID_TOKEN',
      'Link inválido ou expirado. Peça um novo ao dono da frota.',
      'validation',
    ),
  invalidCredentials: () =>
    new DomainError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos', 'unauthorized'),
  invalidSession: () =>
    new DomainError('INVALID_SESSION', 'Sessão expirada. Entre de novo.', 'unauthorized'),
  emailNotConfirmed: () =>
    new DomainError(
      'EMAIL_NOT_CONFIRMED',
      'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
      'forbidden',
    ),
  wrongCurrentPassword: () =>
    new DomainError('WRONG_CURRENT_PASSWORD', 'Senha atual incorreta', 'validation'),
  samePassword: () =>
    new DomainError('SAME_PASSWORD', 'A nova senha precisa ser diferente da atual', 'validation'),
};
