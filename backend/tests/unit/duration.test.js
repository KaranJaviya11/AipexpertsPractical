const { durationToMs, DURATION_PATTERN } = require('../../src/utils/duration');

describe('utils/duration', () => {
  it.each([
    ['30s', 30 * 1000],
    ['5m', 5 * 60 * 1000],
    ['12h', 12 * 60 * 60 * 1000],
    ['7d', 7 * 24 * 60 * 60 * 1000],
    [' 1m ', 60 * 1000],
  ])('converts %p to %p ms', (input, expected) => {
    expect(durationToMs(input)).toBe(expected);
  });

  it.each(['', '5', 'm', '5w', '-5m', '1.5h', 'five minutes', undefined])(
    'throws for invalid duration %p',
    (input) => {
      expect(() => durationToMs(input)).toThrow(/Invalid duration/);
    },
  );

  it('exposes the pattern used by env validation', () => {
    expect(DURATION_PATTERN.test('15m')).toBe(true);
    expect(DURATION_PATTERN.test('15 m')).toBe(false);
  });
});
