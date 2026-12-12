const issueService = require('../services/issue.service');
const { sendSuccess, sendPaginated } = require('../utils/response');

const createIssue = async (req, res) => {
  const issue = await issueService.createIssue(
    req.validated.params.projectId,
    req.validated.body,
    req.user,
  );
  return sendSuccess(res, { statusCode: 201, message: 'Issue created', data: { issue } });
};

const getIssue = async (req, res) => {
  const issue = await issueService.getIssue(req.validated.params.issueId, req.user);
  return sendSuccess(res, { data: { issue } });
};

const updateIssue = async (req, res) => {
  const issue = await issueService.updateIssue(
    req.validated.params.issueId,
    req.validated.body,
    req.user,
  );
  return sendSuccess(res, { message: 'Issue updated', data: { issue } });
};

const updateStatus = async (req, res) => {
  const issue = await issueService.updateIssue(
    req.validated.params.issueId,
    { status: req.validated.body.status },
    req.user,
  );
  return sendSuccess(res, { message: 'Issue status updated', data: { issue } });
};

const deleteIssue = async (req, res) => {
  await issueService.deleteIssue(req.validated.params.issueId, req.user);
  return sendSuccess(res, { message: 'Issue deleted' });
};

const listActivity = async (req, res) => {
  const result = await issueService.listActivity(
    req.validated.params.issueId,
    req.validated.query,
    req.user,
  );
  return sendPaginated(res, result);
};

module.exports = { createIssue, getIssue, updateIssue, updateStatus, deleteIssue, listActivity };
