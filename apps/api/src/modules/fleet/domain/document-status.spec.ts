import { attentionOf, documentStatus } from './document-status.js';

const hoje = '2026-12-04';

describe('documentStatus', () => {
  it.each([
    [null, 'NOT_SET', null],
    ['2026-12-04', 'DUE_SOON', 0],
    ['2027-01-03', 'DUE_SOON', 30],
    ['2027-01-04', 'OK', 31],
    ['2026-12-03', 'OVERDUE', -1],
  ] as const)('vencimento %s → %s (%s dias)', (due, status, days) => {
    expect(documentStatus('IPVA', due, hoje)).toEqual({ type: 'IPVA', dueDate: due, status, days });
  });
});

describe('attentionOf', () => {
  it('vencido tem prioridade sobre vencendo', () => {
    const docs = [
      documentStatus('LICENSING', '2026-12-10', hoje),
      documentStatus('IPVA', '2026-12-03', hoje),
      documentStatus('INSURANCE', null, hoje),
    ];
    expect(attentionOf(docs)).toMatchObject({ type: 'IPVA', status: 'OVERDUE' });
  });

  it('entre dois vencendo, o mais próximo', () => {
    const docs = [
      documentStatus('LICENSING', '2026-12-20', hoje),
      documentStatus('INSURANCE', '2026-12-14', hoje),
    ];
    expect(attentionOf(docs)).toMatchObject({ type: 'INSURANCE', days: 10 });
  });

  it('nada vencendo → null', () => {
    expect(attentionOf([documentStatus('IPVA', '2027-06-01', hoje)])).toBeNull();
  });
});
