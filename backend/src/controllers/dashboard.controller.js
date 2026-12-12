const dashboardService = require('../services/dashboard.service');
const { sendSuccess } = require('../utils/response');

const getStats = async (req, res) => {
  const stats = await dashboardService.getStats(req.user);
  return sendSuccess(res, { data: stats });
};

module.exports = { getStats };
