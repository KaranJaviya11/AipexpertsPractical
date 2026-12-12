const escapeRegex = require('../../src/utils/escapeRegex');

describe('utils/escapeRegex', () => {
  it('leaves plain text unchanged', () => {
    expect(escapeRegex('login bug')).toBe('login bug');
  });

  it('escapes every special regex character', () => {
    const special = '.*+?^${}()|[]\\';
    const pattern = new RegExp(`^${escapeRegex(special)}$`);
    expect(pattern.test(special)).toBe(true);
  });

  it('makes user input match literally', () => {
    const pattern = new RegExp(escapeRegex('a.c'), 'i');
    expect(pattern.test('A.C')).toBe(true);
    expect(pattern.test('abc')).toBe(false);
  });

  it('converts non-string input to a string', () => {
    expect(escapeRegex(12.5)).toBe('12\\.5');
  });
});
