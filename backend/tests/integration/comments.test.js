const mongoose = require('mongoose');
const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUserAndLogin,
  createProject,
  createIssue,
  auth,
} = require('../helpers/factories');
const Comment = require('../../src/models/Comment');

useTestDatabase();

const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

const setup = async () => {
  const admin = await createUserAndLogin(ROLES.ADMIN, { name: 'Alice Admin' });
  const manager = await createUserAndLogin(ROLES.MANAGER, { name: 'Sarah Manager' });
  const member = await createUserAndLogin(ROLES.MEMBER, { name: 'John Member' });
  const outsider = await createUserAndLogin(ROLES.MEMBER, { name: 'Out Sider' });
  const project = await createProject({
    createdBy: admin.user,
    members: [manager.user, member.user],
    key: 'ECOM',
  });
  const issue = await createIssue(manager.token, project._id);
  return { admin, manager, member, outsider, project, issue };
};

const addComment = (token, issueId, content) =>
  request(app).post(`/api/issues/${issueId}/comments`).set(auth(token)).send({ content });

/** Moves a comment's createdAt into the past (Mongoose treats createdAt as immutable). */
const backdateComment = (commentId, minutesAgo) =>
  Comment.collection.updateOne(
    { _id: new mongoose.Types.ObjectId(String(commentId)) },
    { $set: { createdAt: new Date(Date.now() - minutesAgo * 60 * 1000) } },
  );

describe('POST /api/issues/:issueId/comments', () => {
  it('adds a trimmed comment with the author and records activity', async () => {
    const { member, issue } = await setup();

    const res = await addComment(member.token, issue._id, '  I found the root cause.  ');

    expect(res.status).toBe(201);
    expect(res.body.data.comment).toMatchObject({
      content: 'I found the root cause.',
      editedAt: null,
      issue: issue._id,
    });
    expect(res.body.data.comment.author).toMatchObject({
      _id: String(member.user._id),
      name: 'John Member',
      role: ROLES.MEMBER,
    });

    const activity = await request(app)
      .get(`/api/issues/${issue._id}/activity`)
      .set(auth(member.token));
    expect(activity.body.data[0]).toMatchObject({
      action: 'COMMENT_ADDED',
      message: 'John Member added a comment',
    });
  });

  it.each([
    ['blank content', '   ', 'content cannot be empty'],
    ['empty content', '', 'content cannot be empty'],
  ])('returns 400 for %s', async (_label, content, message) => {
    const { member, issue } = await setup();
    const res = await addComment(member.token, issue._id, content);
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toContain(message);
  });

  it('returns 400 for content over 2000 characters or missing content', async () => {
    const { member, issue } = await setup();
    expect((await addComment(member.token, issue._id, 'x'.repeat(2001))).status).toBe(400);
    const missing = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(auth(member.token))
      .send({});
    expect(missing.status).toBe(400);
  });

  it('returns 403 for a non-member and 404 for an unknown issue', async () => {
    const { outsider, member, issue } = await setup();
    expect((await addComment(outsider.token, issue._id, 'Hi')).status).toBe(403);
    const unknown = await addComment(member.token, UNKNOWN_ID, 'Hi');
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toBe('Issue not found');
  });
});

describe('GET /api/issues/:issueId/comments', () => {
  it('lists comments oldest first with pagination', async () => {
    const { manager, member, issue } = await setup();
    await addComment(member.token, issue._id, 'First');
    await addComment(manager.token, issue._id, 'Second');
    await addComment(member.token, issue._id, 'Third');

    const res = await request(app)
      .get(`/api/issues/${issue._id}/comments?limit=2`)
      .set(auth(member.token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data.map((c) => c.content)).toEqual(['First', 'Second']);
    expect(res.body.data[1].author.name).toBe('Sarah Manager');

    const page2 = await request(app)
      .get(`/api/issues/${issue._id}/comments?limit=2&page=2`)
      .set(auth(member.token));
    expect(page2.body.data.map((c) => c.content)).toEqual(['Third']);
  });

  it('returns 403 for a non-member', async () => {
    const { outsider, issue } = await setup();
    const res = await request(app)
      .get(`/api/issues/${issue._id}/comments`)
      .set(auth(outsider.token));
    expect(res.status).toBe(403);
  });
});

describe('PATCH /api/comments/:commentId', () => {
  it('lets the author edit within the window and sets editedAt', async () => {
    const { member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Original');
    const id = created.body.data.comment._id;

    const res = await request(app)
      .patch(`/api/comments/${id}`)
      .set(auth(member.token))
      .send({ content: 'Edited' });

    expect(res.status).toBe(200);
    expect(res.body.data.comment.content).toBe('Edited');
    expect(res.body.data.comment.editedAt).not.toBeNull();
  });

  it('does not set editedAt when the content is unchanged', async () => {
    const { member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Same');
    const res = await request(app)
      .patch(`/api/comments/${created.body.data.comment._id}`)
      .set(auth(member.token))
      .send({ content: '  Same ' });
    expect(res.status).toBe(200);
    expect(res.body.data.comment.editedAt).toBeNull();
  });

  it('still allows editing just inside the window', async () => {
    const { member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Original');
    const id = created.body.data.comment._id;
    await backdateComment(id, 19);

    const res = await request(app)
      .patch(`/api/comments/${id}`)
      .set(auth(member.token))
      .send({ content: 'Edited late' });
    expect(res.status).toBe(200);
  });

  it('returns 403 after the edit window', async () => {
    const { member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Original');
    const id = created.body.data.comment._id;
    await backdateComment(id, 21);

    const res = await request(app)
      .patch(`/api/comments/${id}`)
      .set(auth(member.token))
      .send({ content: 'Too late' });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Comments can only be edited within 20 minutes of posting');
    expect((await Comment.findById(id)).content).toBe('Original');
  });

  it.each(['manager', 'admin'])(
    "returns 403 when a %s edits someone else's comment",
    async (who) => {
      const ctx = await setup();
      const created = await addComment(ctx.member.token, ctx.issue._id, 'Original');

      const res = await request(app)
        .patch(`/api/comments/${created.body.data.comment._id}`)
        .set(auth(ctx[who].token))
        .send({ content: 'Hijacked' });

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('You can only edit your own comments');
    },
  );

  it('returns 404 for an unknown comment and 400 for blank content', async () => {
    const { member, issue } = await setup();
    const unknown = await request(app)
      .patch(`/api/comments/${UNKNOWN_ID}`)
      .set(auth(member.token))
      .send({ content: 'Hello' });
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toBe('Comment not found');

    const created = await addComment(member.token, issue._id, 'Original');
    const blank = await request(app)
      .patch(`/api/comments/${created.body.data.comment._id}`)
      .set(auth(member.token))
      .send({ content: ' ' });
    expect(blank.status).toBe(400);
  });

  it('returns 403 for a user outside the project', async () => {
    const { member, outsider, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Original');
    const res = await request(app)
      .patch(`/api/comments/${created.body.data.comment._id}`)
      .set(auth(outsider.token))
      .send({ content: 'Hello' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/comments/:commentId', () => {
  it('lets the author delete their own comment (even after the edit window)', async () => {
    const { member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Mine');
    const id = created.body.data.comment._id;
    await backdateComment(id, 60);

    const res = await request(app).delete(`/api/comments/${id}`).set(auth(member.token));
    expect(res.status).toBe(200);
    expect(await Comment.countDocuments({ _id: id })).toBe(0);
  });

  it('lets an ADMIN delete any comment', async () => {
    const { admin, member, issue } = await setup();
    const created = await addComment(member.token, issue._id, 'Spam');
    const res = await request(app)
      .delete(`/api/comments/${created.body.data.comment._id}`)
      .set(auth(admin.token));
    expect(res.status).toBe(200);
  });

  it.each(['manager', 'member'])(
    "returns 403 when a %s deletes someone else's comment",
    async (who) => {
      const ctx = await setup();
      const author = who === 'member' ? ctx.manager : ctx.member;
      const created = await addComment(author.token, ctx.issue._id, 'Keep me');

      const res = await request(app)
        .delete(`/api/comments/${created.body.data.comment._id}`)
        .set(auth(ctx[who].token));

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('You can only delete your own comments');
      expect(await Comment.countDocuments()).toBe(1);
    },
  );

  it('returns 404 for an unknown comment and 400 for an invalid id', async () => {
    const { admin } = await setup();
    expect(
      (await request(app).delete(`/api/comments/${UNKNOWN_ID}`).set(auth(admin.token))).status,
    ).toBe(404);
    expect((await request(app).delete('/api/comments/nope').set(auth(admin.token))).status).toBe(
      400,
    );
  });
});
