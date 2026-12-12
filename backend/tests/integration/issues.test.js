const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUserAndLogin,
  createProject,
  createIssue,
  isoDay,
  auth,
} = require('../helpers/factories');
const Issue = require('../../src/models/Issue');
const Comment = require('../../src/models/Comment');
const Activity = require('../../src/models/Activity');
const Project = require('../../src/models/Project');
const User = require('../../src/models/User');

useTestDatabase();

const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

/** ADMIN, MANAGER and two MEMBERs, all members of project ECOM; plus an outsider. */
const setup = async () => {
  const admin = await createUserAndLogin(ROLES.ADMIN, { name: 'Alice Admin' });
  const manager = await createUserAndLogin(ROLES.MANAGER, { name: 'Sarah Manager' });
  const member = await createUserAndLogin(ROLES.MEMBER, { name: 'John Member' });
  const otherMember = await createUserAndLogin(ROLES.MEMBER, { name: 'Mary Member' });
  const outsider = await createUserAndLogin(ROLES.MEMBER, { name: 'Out Sider' });
  const project = await createProject({
    createdBy: admin.user,
    members: [manager.user, member.user, otherMember.user],
    key: 'ECOM',
  });
  return { admin, manager, member, otherMember, outsider, project };
};

const activityOf = async (token, issueId) => {
  const res = await request(app).get(`/api/issues/${issueId}/activity`).set(auth(token));
  expect(res.status).toBe(200);
  return res.body;
};

describe('POST /api/projects/:projectId/issues', () => {
  it('creates issues with sequential keys, defaults and the creator as reporter', async () => {
    const { manager, project } = await setup();

    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(manager.token))
      .send({ title: 'Fix login issue', type: 'bug', description: 'Login fails' });

    expect(res.status).toBe(201);
    expect(res.body.data.issue).toMatchObject({
      key: 'ECOM-101',
      issueNumber: 101,
      title: 'Fix login issue',
      type: 'BUG',
      status: 'TODO',
      priority: 'MEDIUM',
      assignee: null,
      dueDate: null,
    });
    expect(res.body.data.issue.reporter._id).toBe(String(manager.user._id));

    const second = await createIssue(manager.token, project._id, { title: 'Second one' });
    expect(second.key).toBe('ECOM-102');
  });

  it('ignores a reporter sent by the client (unknown field -> 400)', async () => {
    const { member, otherMember, project } = await setup();
    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(member.token))
      .send({ title: 'Spoofed', type: 'TASK', reporter: String(otherMember.user._id) });
    expect(res.status).toBe(400);
  });

  it('lets ADMIN/MANAGER assign to any project member and records the assignment', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
      priority: 'HIGH',
      dueDate: isoDay(3),
    });

    expect(issue.assignee).toMatchObject({ _id: String(member.user._id), name: 'John Member' });
    expect(issue.priority).toBe('HIGH');
    expect(issue.dueDate.slice(0, 10)).toBe(isoDay(3));

    const activity = await activityOf(manager.token, issue._id);
    expect(activity.data.map((a) => a.message).sort()).toEqual([
      'Sarah Manager assigned ECOM-101 to John Member',
      'Sarah Manager created ECOM-101',
    ]);
  });

  it('lets a MEMBER create unassigned or self-assigned issues only', async () => {
    const { member, otherMember, project } = await setup();

    const unassigned = await createIssue(member.token, project._id);
    expect(unassigned.assignee).toBeNull();

    const self = await createIssue(member.token, project._id, {
      assigneeId: String(member.user._id),
    });
    expect(self.assignee._id).toBe(String(member.user._id));

    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(member.token))
      .send({ title: 'For Mary', type: 'TASK', assigneeId: String(otherMember.user._id) });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Members can only assign issues to themselves');
  });

  it('returns 400 when the assignee is not a project member', async () => {
    const { manager, outsider, project } = await setup();
    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(manager.token))
      .send({ title: 'Assign outsider', type: 'TASK', assigneeId: String(outsider.user._id) });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Assignee must be a member of this project');
    expect(await Issue.countDocuments()).toBe(0);
  });

  it('accepts a due date of today and rejects one in the past', async () => {
    const { manager, project } = await setup();

    const today = await createIssue(manager.token, project._id, { dueDate: isoDay(0) });
    expect(today.dueDate.slice(0, 10)).toBe(isoDay(0));

    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(manager.token))
      .send({ title: 'Too late', type: 'TASK', dueDate: isoDay(-1) });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toContain('dueDate cannot be in the past');
  });

  it.each([
    ['missing title', { type: 'TASK' }, 'title'],
    ['short title', { title: 'ab', type: 'TASK' }, 'title'],
    ['missing type', { title: 'Valid title' }, 'type'],
    ['unknown type', { title: 'Valid title', type: 'EPIC' }, 'type'],
    ['unknown priority', { title: 'Valid title', type: 'TASK', priority: 'URGENT' }, 'priority'],
    ['unknown status', { title: 'Valid title', type: 'TASK', status: 'BLOCKED' }, 'status'],
    ['invalid assigneeId', { title: 'Valid title', type: 'TASK', assigneeId: 'bob' }, 'assigneeId'],
    ['invalid dueDate', { title: 'Valid title', type: 'TASK', dueDate: 'tomorrow' }, 'dueDate'],
  ])('returns 400 for %s', async (_label, body, field) => {
    const { manager, project } = await setup();
    const res = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(manager.token))
      .send(body);
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });

  it('returns 403 for a non-member and 404 for an unknown project', async () => {
    const { outsider, admin, project } = await setup();
    const forbidden = await request(app)
      .post(`/api/projects/${project._id}/issues`)
      .set(auth(outsider.token))
      .send({ title: 'Not mine', type: 'TASK' });
    expect(forbidden.status).toBe(403);

    const unknown = await request(app)
      .post(`/api/projects/${UNKNOWN_ID}/issues`)
      .set(auth(admin.token))
      .send({ title: 'Nowhere', type: 'TASK' });
    expect(unknown.status).toBe(404);
  });
});

describe('GET /api/issues/:issueId', () => {
  it('returns the issue to a project member', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id);
    const res = await request(app).get(`/api/issues/${issue._id}`).set(auth(member.token));
    expect(res.status).toBe(200);
    expect(res.body.data.issue.key).toBe('ECOM-101');
    expect(res.body.data.issue.reporter.name).toBe('Sarah Manager');
  });

  it('returns 403 for a non-member, 404 for unknown and 400 for an invalid id', async () => {
    const { manager, outsider, project } = await setup();
    const issue = await createIssue(manager.token, project._id);

    const forbidden = await request(app).get(`/api/issues/${issue._id}`).set(auth(outsider.token));
    expect(forbidden.status).toBe(403);

    const unknown = await request(app).get(`/api/issues/${UNKNOWN_ID}`).set(auth(manager.token));
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toBe('Issue not found');

    const invalid = await request(app).get('/api/issues/xyz').set(auth(manager.token));
    expect(invalid.status).toBe(400);
  });
});

describe('PATCH /api/issues/:issueId', () => {
  it('lets a MANAGER change any field and logs priority/status/assignee changes', async () => {
    const { manager, member, otherMember, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(manager.token))
      .send({
        title: 'Updated title',
        priority: 'CRITICAL',
        status: 'IN_PROGRESS',
        assigneeId: String(otherMember.user._id),
        dueDate: isoDay(5),
      });

    expect(res.status).toBe(200);
    expect(res.body.data.issue).toMatchObject({
      title: 'Updated title',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
    });
    expect(res.body.data.issue.assignee._id).toBe(String(otherMember.user._id));

    const messages = (await activityOf(manager.token, issue._id)).data.map((a) => a.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        'Sarah Manager changed priority from Medium to Critical',
        'Sarah Manager changed ECOM-101 status from TO DO to IN PROGRESS',
        'Sarah Manager assigned ECOM-101 to Mary Member',
      ]),
    );
    expect(messages).toHaveLength(5); // created + assigned (on create) + 3 changes
  });

  it('unassigns and clears the due date with null', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
      dueDate: isoDay(2),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(manager.token))
      .send({ assigneeId: null, dueDate: null });

    expect(res.status).toBe(200);
    expect(res.body.data.issue.assignee).toBeNull();
    expect(res.body.data.issue.dueDate).toBeNull();
    const activity = await activityOf(manager.token, issue._id);
    expect(activity.data[0].message).toBe('Sarah Manager unassigned ECOM-101');
  });

  it('does not log activity when values do not change', async () => {
    const { manager, project } = await setup();
    const issue = await createIssue(manager.token, project._id, { priority: 'HIGH' });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(manager.token))
      .send({ priority: 'HIGH', status: 'TODO' });

    expect(res.status).toBe(200);
    expect(await Activity.countDocuments({ issue: issue._id })).toBe(1);
  });

  it('lets a MEMBER update their own assigned issue', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(member.token))
      .send({ title: 'Member edit', priority: 'LOW' });

    expect(res.status).toBe(200);
    expect(res.body.data.issue).toMatchObject({ title: 'Member edit', priority: 'LOW' });
  });

  it('returns 403 when a MEMBER updates an issue not assigned to them', async () => {
    const { manager, member, otherMember, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(otherMember.user._id),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(member.token))
      .send({ title: 'Not mine' });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Members can only update issues assigned to them');
  });

  it('returns 403 when a MEMBER changes the assignee of their issue', async () => {
    const { manager, member, otherMember, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(auth(member.token))
      .send({ assigneeId: String(otherMember.user._id) });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Members cannot change the assignee');
    expect(String((await Issue.findById(issue._id)).assignee)).toBe(String(member.user._id));
  });

  it('returns 400 for a non-member assignee, an empty body, or a past due date', async () => {
    const { manager, outsider, project } = await setup();
    const issue = await createIssue(manager.token, project._id);
    const patch = (body) =>
      request(app).patch(`/api/issues/${issue._id}`).set(auth(manager.token)).send(body);

    const outsiderRes = await patch({ assigneeId: String(outsider.user._id) });
    expect(outsiderRes.status).toBe(400);
    expect(outsiderRes.body.message).toBe('Assignee must be a member of this project');

    expect((await patch({})).status).toBe(400);
    expect((await patch({ dueDate: isoDay(-2) })).status).toBe(400);
  });
});

describe('PATCH /api/issues/:issueId/status', () => {
  it('moves the issue and records the status change', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id, {
      assigneeId: String(member.user._id),
    });

    const res = await request(app)
      .patch(`/api/issues/${issue._id}/status`)
      .set(auth(member.token))
      .send({ status: 'in_review' });

    expect(res.status).toBe(200);
    expect(res.body.data.issue.status).toBe('IN_REVIEW');

    const activity = await activityOf(member.token, issue._id);
    expect(activity.data[0]).toMatchObject({
      action: 'STATUS_CHANGED',
      from: 'TODO',
      to: 'IN_REVIEW',
      message: 'John Member changed ECOM-101 status from TO DO to IN REVIEW',
    });
    expect(activity.data[0].actor.name).toBe('John Member');
  });

  it('returns 400 for an unknown status and 403 for a MEMBER on an issue not assigned to them', async () => {
    const { manager, member, project } = await setup();
    const issue = await createIssue(manager.token, project._id);

    const invalid = await request(app)
      .patch(`/api/issues/${issue._id}/status`)
      .set(auth(manager.token))
      .send({ status: 'BLOCKED' });
    expect(invalid.status).toBe(400);

    const forbidden = await request(app)
      .patch(`/api/issues/${issue._id}/status`)
      .set(auth(member.token))
      .send({ status: 'DONE' });
    expect(forbidden.status).toBe(403);
  });
});

describe('DELETE /api/issues/:issueId', () => {
  it('lets an ADMIN delete an issue with its comments and activity', async () => {
    const { admin, manager, project } = await setup();
    const issue = await createIssue(manager.token, project._id);
    await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(auth(manager.token))
      .send({ content: 'A comment' })
      .expect(201);
    expect(await Comment.countDocuments({ issue: issue._id })).toBe(1);
    expect(await Activity.countDocuments({ issue: issue._id })).toBe(2);

    const res = await request(app).delete(`/api/issues/${issue._id}`).set(auth(admin.token));

    expect(res.status).toBe(200);
    expect(await Issue.countDocuments({ _id: issue._id })).toBe(0);
    expect(await Comment.countDocuments({ issue: issue._id })).toBe(0);
    expect(await Activity.countDocuments({ issue: issue._id })).toBe(0);

    const after = await request(app).get(`/api/issues/${issue._id}`).set(auth(admin.token));
    expect(after.status).toBe(404);
  });

  it.each(['manager', 'member'])('returns 403 for a %s', async (who) => {
    const ctx = await setup();
    const issue = await createIssue(ctx.manager.token, ctx.project._id, {
      assigneeId: String(ctx.member.user._id),
    });
    const res = await request(app).delete(`/api/issues/${issue._id}`).set(auth(ctx[who].token));
    expect(res.status).toBe(403);
    expect(await Issue.countDocuments({ _id: issue._id })).toBe(1);
  });

  it('returns 404 for an unknown issue', async () => {
    const { admin } = await setup();
    const res = await request(app).delete(`/api/issues/${UNKNOWN_ID}`).set(auth(admin.token));
    expect(res.status).toBe(404);
  });
});

describe('GET /api/issues/:issueId/activity', () => {
  it('returns newest first with pagination', async () => {
    const { manager, project } = await setup();
    const issue = await createIssue(manager.token, project._id);
    for (const status of ['IN_PROGRESS', 'IN_REVIEW', 'DONE']) {
      await request(app)
        .patch(`/api/issues/${issue._id}/status`)
        .set(auth(manager.token))
        .send({ status })
        .expect(200);
    }

    const res = await request(app)
      .get(`/api/issues/${issue._id}/activity?page=1&limit=2`)
      .set(auth(manager.token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 2, total: 4, totalPages: 2 });
    expect(res.body.data.map((a) => a.message)).toEqual([
      'Sarah Manager changed ECOM-101 status from IN REVIEW to DONE',
      'Sarah Manager changed ECOM-101 status from IN PROGRESS to IN REVIEW',
    ]);

    const page2 = await request(app)
      .get(`/api/issues/${issue._id}/activity?page=2&limit=2`)
      .set(auth(manager.token));
    expect(page2.body.data[1].message).toBe('Sarah Manager created ECOM-101');
  });

  it('returns 403 for a non-member', async () => {
    const { manager, outsider, project } = await setup();
    const issue = await createIssue(manager.token, project._id);
    const res = await request(app)
      .get(`/api/issues/${issue._id}/activity`)
      .set(auth(outsider.token));
    expect(res.status).toBe(403);
  });
});

describe('deleted users in activity', () => {
  it('shows "Deleted user" when the actor no longer exists', async () => {
    const { admin, project } = await setup();
    const { user: ghost, token } = await createUserAndLogin(ROLES.MANAGER);
    await Project.updateOne({ _id: project._id }, { $push: { members: ghost._id } });
    const issue = await createIssue(token, project._id);
    await User.deleteOne({ _id: ghost._id });

    const activity = await activityOf(admin.token, issue._id);
    expect(activity.data[0].message).toBe('Deleted user created ECOM-101');
  });
});
