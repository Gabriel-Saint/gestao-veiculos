import { dueStatus } from './due-status.js';

describe('dueStatus', () => {
  const today = '2026-12-04';

  it.each([
    ['2026-12-04', 'DUE_SOON', 0],
    ['2027-01-03', 'DUE_SOON', 30],
    ['2027-01-04', 'OK', 31],
    ['2026-12-03', 'OVERDUE', -1],
  ])('%s → %s (%i dias)', (due, status, days) => {
    expect(dueStatus(due, today)).toEqual({ dueDate: due, status, days });
  });
});
