const mongoose = require('mongoose');

/**
 * One login = one session. The raw refresh token lives only in the user's httpOnly
 * cookie; the database keeps its SHA-256 hash.
 */
const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    refreshTokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    // Hash of the token that was replaced at the last refresh. Seeing it again means the
    // old token was reused (possibly stolen), so the session is revoked.
    previousRefreshTokenHash: {
      type: String,
      default: null,
      index: true,
    },
    // Fixed at login; refreshing does not extend it.
    expiresAt: {
      type: Date,
      required: true,
    },
    userAgent: { type: String, default: null, maxlength: 500 },
    ip: { type: String, default: null, maxlength: 100 },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false },
);

// MongoDB removes the document once expiresAt has passed (checked about once a minute).
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Session', sessionSchema);
