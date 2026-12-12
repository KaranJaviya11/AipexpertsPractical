const {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  getPagination,
  encodeCursor,
  decodeCursor,
} = require('../../src/utils/pagination');
const ApiError = require('../../src/utils/ApiError');

const toBase64Url = (value) => Buffer.from(value).toString('base64url');

describe('utils/pagination', () => {
  describe('getPagination', () => {
    it('uses defaults when nothing is passed', () => {
      expect(getPagination()).toEqual({ page: DEFAULT_PAGE, limit: DEFAULT_LIMIT, skip: 0 });
    });

    it('computes skip from page and limit', () => {
      expect(getPagination({ page: 3, limit: 10 })).toEqual({ page: 3, limit: 10, skip: 20 });
    });
  });

  describe('cursor', () => {
    const doc = {
      createdAt: new Date('2026-05-01T10:00:00.000Z'),
      _id: '64b7f0c2a1b2c3d4e5f60718',
    };

    it('round-trips createdAt and id', () => {
      const cursor = encodeCursor(doc);
      expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/);
      const decoded = decodeCursor(cursor);
      expect(decoded.id).toBe(doc._id);
      expect(decoded.createdAt.toISOString()).toBe(doc.createdAt.toISOString());
    });

    it.each([
      ['not base64 json', 'garbage'],
      ['invalid date', toBase64Url(JSON.stringify({ c: 'nope', id: '64b7f0c2a1b2c3d4e5f60718' }))],
      ['invalid id', toBase64Url(JSON.stringify({ c: '2026-05-01T10:00:00.000Z', id: '123' }))],
      ['missing fields', toBase64Url(JSON.stringify({}))],
    ])('throws a 400 ApiError for %s', (_label, cursor) => {
      expect.assertions(3);
      try {
        decodeCursor(cursor);
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect(err.statusCode).toBe(400);
        expect(err.message).toBe('Invalid cursor');
      }
    });
  });
});
