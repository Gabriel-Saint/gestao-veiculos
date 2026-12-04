import { Driver } from './driver.js';

const carlos = (over: Partial<Parameters<typeof Driver.invite>[0]> = {}) =>
  Driver.invite({
    id: 'd1',
    userId: 'u1',
    fleetId: 'fleet-a',
    name: '  Carlos  ',
    email: ' Carlos@Exemplo.com ',
    cnhNumber: '123.456.789-01',
    cnhDue: '2028-05-10',
    vehicleIds: ['v1', 'v1', 'v2'],
    ...over,
  });

const code = (c: string) => expect.objectContaining({ code: c });

describe('Driver', () => {
  it('convida pendente com dados normalizados e veículos sem repetição', () => {
    const d = carlos();
    expect(d.name).toBe('Carlos');
    expect(d.email).toBe('carlos@exemplo.com');
    expect(d.status).toBe('PENDING');
    expect(d.cnhNumber).toBe('12345678901');
    expect(d.vehicleIds).toEqual(['v1', 'v2']);
  });

  it.each([
    [{ name: '   ' }, 'INVALID_NAME'],
    [{ name: 'x'.repeat(101) }, 'INVALID_NAME'],
    [{ email: 'carlos' }, 'INVALID_EMAIL'],
    [{ cnhNumber: '123' }, 'INVALID_CNH'],
    [{ cnhDue: '2028-02-30' }, 'INVALID_CNH_DUE'],
    [{ cnhDue: '1999-12-31' }, 'INVALID_CNH_DUE'],
    [{ cnhDue: '2101-01-01' }, 'INVALID_CNH_DUE'],
  ])('recusa %o', (over, c) => {
    expect(() => carlos(over)).toThrow(code(c));
  });

  it('aceita CNH já vencida', () => {
    expect(carlos({ cnhDue: '2020-01-01' }).cnhDue).toBe('2020-01-01');
  });

  it('update é atômico', () => {
    const d = carlos();
    expect(() => d.update({ name: 'Carlos Silva', cnhDue: 'ontem' })).toThrow(
      code('INVALID_CNH_DUE'),
    );
    expect(d.name).toBe('Carlos');

    d.update({ name: 'Carlos Silva', cnhNumber: '98765432100', vehicleIds: ['v3', 'v3'] });
    expect(d.name).toBe('Carlos Silva');
    expect(d.cnhNumber).toBe('98765432100');
    expect(d.vehicleIds).toEqual(['v3']);
  });

  it('estado da CNH usa o dia de hoje em Brasília', () => {
    // 01h UTC de 05/12 ainda é 04/12 em São Paulo
    const now = new Date('2026-12-05T01:00:00Z');
    expect(carlos({ cnhDue: '2026-12-04' }).cnhState(now)).toEqual({
      dueDate: '2026-12-04',
      status: 'DUE_SOON',
      days: 0,
    });
    expect(carlos({ cnhDue: '2026-12-03' }).cnhState(now).status).toBe('OVERDUE');
  });

  it('só reenvia convite enquanto pendente', () => {
    expect(() => carlos().assertCanResendInvite()).not.toThrow();
    const ativo = Driver.restore({ ...propsOf(carlos()), status: 'ACTIVE' });
    expect(() => ativo.assertCanResendInvite()).toThrow(code('DRIVER_ALREADY_ACTIVE'));
  });
});

function propsOf(d: Driver) {
  return {
    id: d.id,
    userId: d.userId,
    fleetId: d.fleetId,
    name: d.name,
    email: d.email,
    status: d.status,
    cnhNumber: d.cnhNumber,
    cnhDue: d.cnhDue,
    vehicleIds: [...d.vehicleIds],
  };
}
