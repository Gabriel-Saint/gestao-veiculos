import { CryptoTokenGenerator } from './crypto-token-generator.js';

describe('CryptoTokenGenerator', () => {
  const gen = new CryptoTokenGenerator();

  it('gera valores url-safe de 43 caracteres, diferentes a cada chamada', () => {
    const a = gen.generate();
    const b = gen.generate();
    expect(a.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a.value).not.toBe(b.value);
  });

  it('o hash guardado é o SHA-256 do valor e não o próprio valor', () => {
    const { value, hash } = gen.generate();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(gen.hash(value));
    expect(hash).not.toContain(value);
  });
});
