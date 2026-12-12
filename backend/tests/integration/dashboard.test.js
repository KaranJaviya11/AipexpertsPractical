const mongoose = require('mongoose');
const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUserAndLogin,
  createProject,
  auth,
} = require('../helpers/factories');
const Issue = require('../../src/models/Issue');
const { startOfTodayUtc } = require('../../src/utils/dates');

useTestDatabase();

const DAY_MS = 24 * 60 * 60 * 1000;
const dayOffset = (days) => new Date(startOfTodayUtc().getTime() + days * DAY_MS);

let issueNumber = 100;

/** Inserts an issue directly, so past due dates can be used. */
const insertIssue = (project, reporter, fields = {}) => {
  issueNumber += 1;
  return Issue.create({
    project: project._id,
    issueNumber,
    key: `${project.key}-${issueNumber}`,
    title: `Issue ${issueNumber}`,
    type: 'TASK',
    reporter: reporter._id,
    ...fields,
  });
};

const getStats = (token) => request(app).get('/api/dashboard/stats').set(auth(token));

describe('GET /api/dashboard/stats', () => {
  let admin;
  let member;
  let otherProject;

  beforeEach(async () => {
    admin = await createUserAndLogin(ROLES.ADMIN);
    member = await createUserAndLogin(ROLES.MEMBER, { name: 'John Member' });

    const memberProject = await createProject({
      createdBy: admin.user,
      members: [member.user],
      key: 'ALP',
      name: 'Alpha',
      status: 'ACTIVE',
    });
    otherProject = await createProject({ createdBy: admin.user, key: 'BET', status: 'ACTIVE' });
    await createProject({ createdBy: admin.user, key: 'GAM', status: 'ON_HOLD' });

    const r = admin.user;
    // Alpha (member's project)
    await insertIssue(memberProject, r, {
      status: 'TODO',
      priority: 'LOW',
      dueDate: dayOffset(-2),
    }); // overdue
    await insertIssue(memberProject, r, {
      status: 'IN_PROGRESS',
      priority: 'CRITICAL',
      dueDate: dayOffset(0),
      assignee: member.user._id,
    }); // due today
    await insertIssue(memberProject, r, {
      status: 'TODO',
      priority: 'HIGH',
      dueDate: dayOffset(0),
    }); // due today
    await insertIssue(memberProject, r, {
      status: 'DONE',
      priority: 'HIGH',
      dueDate: dayOffset(-5),
    }); // done, not overdue
    await insertIssue(memberProject, r, {
      status: 'DONE',
      priority: 'MEDIUM',
      dueDate: dayOffset(0),
    }); // done, not due today
    await insertIssue(memberProject, r, {
      status: 'IN_REVIEW',
      priority: 'MEDIUM',
      dueDate: dayOffset(3),
    });
    await insertIssue(memberProject, r, { status: 'TODO', priority: 'MEDIUM' }); // no due date
    // Beta (member is not in it)
    await insertIssue(otherProject, r, {
      status: 'TODO',
      priority: 'CRITICAL',
      dueDate: dayOffset(-1),
    }); // overdue
    await insertIssue(otherProject, r, { status: 'DONE', priority: 'LOW' });
  });

  it('gives an ADMIN numbers for every project', async () => {
    const res = await getStats(admin.token);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalProjects: 3,
      activeProjects: 2,
      totalIssues: 9,
      openIssues: 6,
      completedIssues: 3,
      overdueIssues: 2,
      byStatus: { TODO: 4, IN_PROGRESS: 1, IN_REVIEW: 1, DONE: 3 },
      openByPriority: { LOW: 1, MEDIUM: 2, HIGH: 1, CRITICAL: 2 },
    });
    expect(res.body.data.dueToday.total).toBe(2);
  });

  it('limits a MEMBER to their own projects', async () => {
    const res = await getStats(member.token);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalProjects: 1,
      activeProjects: 1,
      totalIssues: 7,
      openIssues: 5,
      completedIssues: 2,
      overdueIssues: 1, // due today and DONE issues are not overdue
      byStatus: { TODO: 3, IN_PROGRESS: 1, IN_REVIEW: 1, DONE: 2 },
      openByPriority: { LOW: 1, MEDIUM: 2, HIGH: 1, CRITICAL: 1 },
    });
  });

  it('lists open issues due today, highest priority first, with assignee and project', async () => {
    const res = await getStats(member.token);
    const { dueToday } = res.body.data;

    expect(dueToday.total).toBe(2);
    expect(dueToday.issues.map((i) => i.priority)).toEqual(['CRITICAL', 'HIGH']);
    expect(dueToday.issues[0]).toMatchObject({
      status: 'IN_PROGRESS',
      assignee: { name: 'John Member' },
      project: { name: 'Alpha', key: 'ALP' },
    });
    expect(dueToday.issues[1].assignee).toBeNull();
  });

  it('caps the due-today list at 10 but counts them all', async () => {
    for (let i = 0; i < 11; i += 1) {
      await insertIssue(otherProject, admin.user, { dueDate: dayOffset(0) });
    }
    const res = await getStats(admin.token);
    expect(res.body.data.dueToday.total).toBe(13);
    expect(res.body.data.dueToday.issues).toHaveLength(10);
  });

  it('returns zeros for a user without projects', async () => {
    const { token } = await createUserAndLogin(ROLES.MANAGER);
    const res = await getStats(token);
    expect(res.body.data).toEqual({
      totalProjects: 0,
      activeProjects: 0,
      totalIssues: 0,
      openIssues: 0,
      completedIssues: 0,
      overdueIssues: 0,
      byStatus: { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 },
      openByPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
      dueToday: { total: 0, issues: [] },
    });
  });

  it('returns 400 for any query parameter and 401 without a token', async () => {
    const withQuery = await request(app)
      .get(`/api/dashboard/stats?projectId=${new mongoose.Types.ObjectId()}`)
      .set(auth(admin.token));
    expect(withQuery.status).toBe(400);

    const noToken = await request(app).get('/api/dashboard/stats');
    expect(noToken.status).toBe(401);
  });
});
