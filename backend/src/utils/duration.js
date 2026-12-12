const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const DURATION_PATTERN = /^(\d+)([smhd])$/;

/**
 * Converts a short duration string ("5m", "12h", "7d") to milliseconds.
 * @param {string} value
 * @returns {number}
 */
const durationToMs = (value) => {
  const match = DURATION_PATTERN.exec(String(value).trim());
  if (!match) {
    throw new Error(`Invalid duration "${value}". Use a number followed by s, m, h or d.`);
  }
  return Number(match[1]) * UNIT_MS[match[2]];
};

module.exports = { durationToMs, DURATION_PATTERN };
