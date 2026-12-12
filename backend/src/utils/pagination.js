const ApiError = require('./ApiError');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Converts validated page/limit into Mongo skip/limit values.
 */
const getPagination = ({ page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}) => ({
  page,
  limit,
  skip: (page - 1) * limit,
});

/**
 * Cursor = base64url of {"c": createdAt ISO string, "id": ObjectId string}.
 * Used for keyset pagination sorted by createdAt desc, _id desc.
 */
const encodeCursor = (doc) =>
  Buffer.from(JSON.stringify({ c: doc.createdAt.toISOString(), id: String(doc._id) })).toString(
    'base64url',
  );

const decodeCursor = (cursor) => {
  try {
    const { c, id } = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const createdAt = new Date(c);
    if (Number.isNaN(createdAt.getTime()) || !/^[a-f\d]{24}$/i.test(id)) {
      throw new Error('bad cursor');
    }
    return { createdAt, id };
  } catch {
    throw ApiError.badRequest('Invalid cursor', [{ field: 'cursor', message: 'Invalid cursor' }]);
  }
};

module.exports = {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  getPagination,
  encodeCursor,
  decodeCursor,
};
