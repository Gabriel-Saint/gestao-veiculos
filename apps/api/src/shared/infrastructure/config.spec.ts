import { validateEnv } from './config.js';

const base = {
  DATABASE_URL: 'postgresql://gestao:gestao@localhost:5432/gestao_veiculos',
  JWT_SECRET: 'segredo-de-teste-123',
};

describe('validateEnv', () => {
  it('aplica os padrões do ambiente local', () => {
    const env = validateEnv(base);
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.MAIL_DRIVER).toBe('smtp');
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.APP_URL).toBe('http://localhost:4200');
    expect(env.JWT_ACCESS_TTL).toBe(900);
    expect(env.JWT_REFRESH_DAYS).toBe(7);
  });

  it('recusa DATABASE_URL ausente citando a variável', () => {
    expect(() => validateEnv({ JWT_SECRET: base.JWT_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('recusa JWT_SECRET com menos de 16 caracteres', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'curto' })).toThrow(/JWT_SECRET/);
  });

  it('cita cada variável inválida na mesma mensagem', () => {
    let message = '';
    try {
      validateEnv({ MAIL_DRIVER: 'outro', SMTP_PORT: 'abc' });
    } catch (e) {
      message = (e as Error).message;
    }
    for (const name of ['DATABASE_URL', 'JWT_SECRET', 'MAIL_DRIVER', 'SMTP_PORT']) {
      expect(message).toContain(name);
    }
  });

  it('recusa duração de sessão inválida', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_TTL: '0' })).toThrow(/JWT_ACCESS_TTL/);
    expect(() => validateEnv({ ...base, JWT_REFRESH_DAYS: 'sete' })).toThrow(/JWT_REFRESH_DAYS/);
  });

  describe('envio pelo SES', () => {
    const ses = { ...base, MAIL_DRIVER: 'ses' };
    const chaves = {
      AWS_ACCESS_KEY_ID: 'AKIAEXEMPLO',
      AWS_SECRET_ACCESS_KEY: 'segredo/Exemplo+123',
    };

    it('com smtp as chaves da AWS são opcionais e a região tem padrão', () => {
      const env = validateEnv(base);
      expect(env.AWS_REGION).toBe('us-east-2');
      expect(env.AWS_ACCESS_KEY_ID).toBeUndefined();
    });

    it('com ses exige chave e segredo, listando os dois na mesma mensagem', () => {
      expect(() => validateEnv(ses)).toThrow(
        /AWS_ACCESS_KEY_ID: obrigatória com MAIL_DRIVER=ses[\s\S]*AWS_SECRET_ACCESS_KEY: obrigatória com MAIL_DRIVER=ses/,
      );
    });

    it('junta a falta das chaves com outros erros', () => {
      expect(() => validateEnv({ ...ses, SMTP_PORT: 'abc' })).toThrow(
        /SMTP_PORT[\s\S]*AWS_ACCESS_KEY_ID/,
      );
    });

    it('aceita ses completo', () => {
      const env = validateEnv({ ...ses, ...chaves, AWS_REGION: 'us-east-2' });
      expect(env).toMatchObject({ MAIL_DRIVER: 'ses', ...chaves });
    });

    it('recusa chave com espaço ou quebra de linha', () => {
      expect(() => validateEnv({ ...ses, ...chaves, AWS_ACCESS_KEY_ID: 'AKIA X' })).toThrow(
        /AWS_ACCESS_KEY_ID/,
      );
      expect(() => validateEnv({ ...ses, ...chaves, AWS_SECRET_ACCESS_KEY: 'abc\n' })).toThrow(
        /AWS_SECRET_ACCESS_KEY/,
      );
    });

    it('recusa MAIL_DRIVER desconhecido', () => {
      expect(() => validateEnv({ ...base, MAIL_DRIVER: 'outro' })).toThrow(/MAIL_DRIVER/);
    });
  });
});
