const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination } = require('../utils/pagination');
const User = require('../models/User');
const Session = require('../models/Session');

/** Paginated user list with optional search on name/email and role filter. */
const listUsers = async ({ search, role, page, limit }) => {
  const filter = {};
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }
  if (role) {
    filter.role = role;
  }

  const { skip } = getPagination({ page, limit });
  const [data, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return { data, page, limit, total };
};

/**
 * Changes a user's role. The user is logged out everywhere so they start
 * a fresh session with the new role.
 */
const changeRole = async (actorId, userId, role) => {
  if (String(actorId) === String(userId)) {
    throw ApiError.badRequest('You cannot change your own role');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  if (user.role === role) {
    return user;
  }

  user.role = role;
  user.tokenVersion += 1;
  await user.save();
  await Session.deleteMany({ user: user._id });

  return user;
};

module.exports = { listUsers, changeRole };
