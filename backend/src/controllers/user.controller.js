const userService = require('../services/user.service');
const { sendSuccess, sendPaginated } = require('../utils/response');

const listUsers = async (req, res) => {
  const result = await userService.listUsers(req.validated.query);
  return sendPaginated(res, result);
};

const changeRole = async (req, res) => {
  const user = await userService.changeRole(
    req.user._id,
    req.validated.params.userId,
    req.validated.body.role,
  );
  return sendSuccess(res, { message: 'Role updated', data: { user } });
};

module.exports = { listUsers, changeRole };
