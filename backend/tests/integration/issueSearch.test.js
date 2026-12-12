const mongoose = require('mongoose');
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

useTestDatabase();

const setup = async () => {
  const manager = await createUserAndLogin(ROLES.MANAGER, { name: 'Sarah Manager' });
  const member = await createUserAndLogin(ROLES.MEMBER, { name: 'John Member' });
  const outsider = await createUserAndLogin(ROLES.MEMBER);
  const project = await createProject({
    createdBy: manager.user,
    members: [member.user],
    key: 'ECOM',
  });
  return { manager, member, outsider, project };
};

/** Inserts issues with an identical createdAt straight into the collection. */
const insertRawIssues = async (project, reporter, count, { status = 'TODO', createdAt } = {}) => {
  const docs = Array.from({ length: count }, (_v, i) => ({
    _id: new mongoose.Types.ObjectId(),
    project: project._id,
    issueNumber: 500 + i,
    key: `${project.key}-${500 + i}`,
    title: `Raw issue ${i}`,
    description: '',
    type: 'TASK',
    status,
    priority: 'MEDIUM',
    assignee: null,
    reporter: reporter._id,
    dueDate: null,
    createdAt,
    updatedAt: createdAt,
  }));
  await Issue.collection.insertMany(docs);
  return docs;
};

describe('GET /api/projects/:projectId/issues', () => {
  let ctx;
  let list;

  beforeEach(async () => {
    ctx = await setup();
    const { manager, member, project } = ctx;
    const mid = String(member.user._id);
    // ECOM-101 .. ECOM-105
    await createIssue(manager.token, project._id, {
      title: 'Fix login issue',
      type: 'BUG',
      priority: 'HIGH',
      assigneeId: mid,
      dueDate: isoDay(5),
    });
    await createIssue(manager.token, project._id, {
      title: 'Checkout page',
      description: 'Payment LOGIN redirect',
      type: 'STORY',
      priority: 'LOW',
      dueDate: isoDay(1),
    });
    await createIssue(manager.token, project._id, {
      title: 'Write docs',
      type: 'TASK',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      assigneeId: mid,
    });
    await createIssue(manager.token, project._id, {
      title: 'Refactor cart',
      type: 'TASK',
      priority: 'MEDIUM',
      status: 'DONE',
      dueDate: isoDay(10),
    });
    await createIssue(manager.token, project._id, {
      title: 'Misc chores',
      type: 'TASK',
      priority: 'LOW',
    });

    list = async (query = '', token = manager.token) => {
      const res = await request(app)
        .get(`/api/projects/${project._id}/issues${query ? `?${query}` : ''}`)
        .set(auth(token));
      return res;
    };
  });

  const keys = (res) => res.body.data.map((i) => i.key);

  it('returns newest first by default with the pagination shape', async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, page: 1, limit: 20, total: 5, totalPages: 1 });
    expect(keys(res)).toEqual(['ECOM-105', 'ECOM-104', 'ECOM-103', 'ECOM-102', 'ECOM-101']);
    expect(res.body.data[4].assignee.name).toBe('John Member');
    expect(res.body.data[0].reporter.name).toBe('Sarah Manager');
  });

  it('lets any project member list issues', async () => {
    const res = await list('', ctx.member.token);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(5);
  });

  it('searches key, title and description case-insensitively', async () => {
    expect(keys(await list('search=login')).sort()).toEqual(['ECOM-101', 'ECOM-102']);
    expect(keys(await list('search=ecom-103'))).toEqual(['ECOM-103']);
    expect(keys(await list('search=CART'))).toEqual(['ECOM-104']);
    expect((await list('search=(')).body.total).toBe(0);
  });

  it('filters by status, priority, type and assignee', async () => {
    expect(keys(await list('status=in_progress'))).toEqual(['ECOM-103']);
    expect(keys(await list('priority=LOW')).sort()).toEqual(['ECOM-102', 'ECOM-105']);
    expect(keys(await list('type=BUG'))).toEqual(['ECOM-101']);
    expect(keys(await list(`assignee=${ctx.member.user._id}`)).sort()).toEqual([
      'ECOM-101',
      'ECOM-103',
    ]);
    expect(keys(await list('assignee=unassigned')).sort()).toEqual([
      'ECOM-102',
      'ECOM-104',
      'ECOM-105',
    ]);
    expect(keys(await list('type=TASK&priority=LOW'))).toEqual(['ECOM-105']);
  });

  it('sorts by priority rank, not alphabetically', async () => {
    const desc = await list('sortBy=priority&order=desc');
    expect(desc.body.data.map((i) => i.priority)).toEqual([
      'CRITICAL',
      'HIGH',
      'MEDIUM',
      'LOW',
      'LOW',
    ]);

    const asc = await list('sortBy=priority&order=asc');
    expect(asc.body.data.map((i) => i.priority)).toEqual([
      'LOW',
      'LOW',
      'MEDIUM',
      'HIGH',
      'CRITICAL',
    ]);
  });

  it('sorts by due date with missing due dates always last', async () => {
    expect(keys(await list('sortBy=dueDate&order=asc')).slice(0, 3)).toEqual([
      'ECOM-102',
      'ECOM-101',
      'ECOM-104',
    ]);
    const desc = keys(await list('sortBy=dueDate&order=desc'));
    expect(desc.slice(0, 3)).toEqual(['ECOM-104', 'ECOM-101', 'ECOM-102']);
    expect(desc.slice(3).sort()).toEqual(['ECOM-103', 'ECOM-105']);
  });

  it('paginates without overlap', async () => {
    const page1 = await list('limit=2&page=1');
    const page2 = await list('limit=2&page=2');
    const page3 = await list('limit=2&page=3');
    expect(page1.body).toMatchObject({ total: 5, totalPages: 3 });
    const all = [...keys(page1), ...keys(page2), ...keys(page3)];
    expect(all).toHaveLength(5);
    expect(new Set(all).size).toBe(5);
    expect(page1.body.data[0]._priorityRank).toBeUndefined();
  });

  it.each(['sortBy=title', 'assignee=bob', 'order=up', 'status=BLOCKED', 'limit=0', 'foo=bar'])(
    'returns 400 for %s',
    async (query) => {
      const res = await list(query);
      expect(res.status).toBe(400);
    },
  );

  it('returns 403 for a non-member', async () => {
    const res = await list('', ctx.outsider.token);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/projects/:projectId/board', () => {
  it('returns the four columns in order with totals', async () => {
    const { manager, project } = await setup();
    await createIssue(manager.token, project._id, { status: 'TODO' });
    await createIssue(manager.token, project._id, { status: 'TODO' });
    await createIssue(manager.token, project._id, { status: 'IN_REVIEW', priority: 'HIGH' });
    await createIssue(manager.token, project._id, { status: 'DONE' });

    const res = await request(app)
      .get(`/api/projects/${project._id}/board`)
      .set(auth(manager.token));

    expect(res.status).toBe(200);
    const { columns } = res.body.data;
    expect(columns.map((c) => c.status)).toEqual(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']);
    expect(columns.map((c) => c.total)).toEqual([2, 0, 1, 1]);
    expect(columns[0].data.map((i) => i.key)).toEqual(['ECOM-102', 'ECOM-101']);
    expect(columns[0]).toMatchObject({ hasMore: false, nextCursor: null });
    expect(columns[0].data[0].description).toBeUndefined();
  });

  it('applies filters to every column', async () => {
    const { manager, project } = await setup();
    await createIssue(manager.token, project._id, { status: 'TODO', priority: 'HIGH' });
    await createIssue(manager.token, project._id, { status: 'TODO', priority: 'LOW' });
    await createIssue(manager.token, project._id, { status: 'DONE', priority: 'HIGH' });

    const res = await request(app)
      .get(`/api/projects/${project._id}/board?priority=HIGH`)
      .set(auth(manager.token));
    expect(res.body.data.columns.map((c) => c.total)).toEqual([1, 0, 0, 1]);
  });

  it('walks a column with the cursor and returns every issue exactly once', async () => {
    const { manager, project } = await setup();
    // Created via the API (different createdAt) and raw with an identical createdAt,
    // so the _id tie-breaker is exercised too.
    for (let i = 0; i < 4; i += 1) {
      await createIssue(manager.token, project._id, { title: `API issue ${i}` });
    }
    await insertRawIssues(project, manager.user, 5, {
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    await createIssue(manager.token, project._id, { status: 'DONE' });

    const first = await request(app)
      .get(`/api/projects/${project._id}/board?limit=3`)
      .set(auth(manager.token));
    const todo = first.body.data.columns[0];
    expect(todo).toMatchObject({ status: 'TODO', total: 9, hasMore: true });
    expect(todo.data).toHaveLength(3);

    const seen = todo.data.map((i) => i.key);
    let cursor = todo.nextCursor;
    let pages = 1;
    while (cursor) {
      const res = await request(app)
        .get(`/api/projects/${project._id}/board?status=TODO&limit=3&cursor=${cursor}`)
        .set(auth(manager.token));
      expect(res.status).toBe(200);
      expect(res.body.data.columns).toHaveLength(1);
      const column = res.body.data.columns[0];
      seen.push(...column.data.map((i) => i.key));
      cursor = column.nextCursor;
      pages += 1;
      expect(column.hasMore).toBe(Boolean(cursor));
    }

    expect(pages).toBe(3);
    expect(seen).toHaveLength(9);
    expect(new Set(seen).size).toBe(9);
    // Newest first: API issues (created now) come before the raw 2026-01-01 ones.
    expect(seen.slice(0, 4)).toEqual(['ECOM-104', 'ECOM-103', 'ECOM-102', 'ECOM-101']);
  });

  it('treats an empty cursor as the first page', async () => {
    const { manager, project } = await setup();
    await createIssue(manager.token, project._id);
    const res = await request(app)
      .get(`/api/projects/${project._id}/board?status=TODO&cursor=`)
      .set(auth(manager.token));
    expect(res.status).toBe(200);
    expect(res.body.data.columns[0].data).toHaveLength(1);
  });

  it('returns 400 for a cursor without status', async () => {
    const { manager, project } = await setup();
    const res = await request(app)
      .get(`/api/projects/${project._id}/board?cursor=abc`)
      .set(auth(manager.token));
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toContain(
      'status is required when cursor is used',
    );
  });

  it('returns 400 for a made-up cursor and for limit above 50', async () => {
    const { manager, project } = await setup();
    const badCursor = await request(app)
      .get(`/api/projects/${project._id}/board?status=TODO&cursor=madeUpCursor`)
      .set(auth(manager.token));
    expect(badCursor.status).toBe(400);
    expect(badCursor.body.message).toBe('Invalid cursor');

    const badLimit = await request(app)
      .get(`/api/projects/${project._id}/board?limit=51`)
      .set(auth(manager.token));
    expect(badLimit.status).toBe(400);
  });

  it('returns 403 for a non-member', async () => {
    const { outsider, project } = await setup();
    const res = await request(app)
      .get(`/api/projects/${project._id}/board`)
      .set(auth(outsider.token));
    expect(res.status).toBe(403);
  });
});
