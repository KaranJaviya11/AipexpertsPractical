const commentService = require('../services/comment.service');
const { sendSuccess, sendPaginated } = require('../utils/response');

const listComments = async (req, res) => {
  const result = await commentService.listComments(
    req.validated.params.issueId,
    req.validated.query,
    req.user,
  );
  return sendPaginated(res, result);
};

const addComment = async (req, res) => {
  const comment = await commentService.addComment(
    req.validated.params.issueId,
    req.validated.body.content,
    req.user,
  );
  return sendSuccess(res, { statusCode: 201, message: 'Comment added', data: { comment } });
};

const editComment = async (req, res) => {
  const comment = await commentService.editComment(
    req.validated.params.commentId,
    req.validated.body.content,
    req.user,
  );
  return sendSuccess(res, { message: 'Comment updated', data: { comment } });
};

const deleteComment = async (req, res) => {
  await commentService.deleteComment(req.validated.params.commentId, req.user);
  return sendSuccess(res, { message: 'Comment deleted' });
};

module.exports = { listComments, addComment, editComment, deleteComment };
