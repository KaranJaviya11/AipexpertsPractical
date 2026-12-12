const { startOfTodayUtc } = require('../../src/utils/dates');

describe('utils/dates', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns midnight UTC of the current day', () => {
    jest.useFakeTimers({ now: new Date('2026-12-12T18:45:12.345Z') });
    expect(startOfTodayUtc().toISOString()).toBe('2026-12-12T00:00:00.000Z');
  });

  it('uses the UTC day, not the local day', () => {
    jest.useFakeTimers({ now: new Date('2026-03-01T00:00:00.001Z') });
    expect(startOfTodayUtc().toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });

  it('is never later than now', () => {
    expect(startOfTodayUtc().getTime()).toBeLessThanOrEqual(Date.now());
  });
});
