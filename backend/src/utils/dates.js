/** Midnight UTC of the current day. Due dates are stored as dates at midnight UTC. */
const startOfTodayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

module.exports = { startOfTodayUtc };
