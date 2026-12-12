const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUser,
  createUserAndLogin,
  createProject,
  createIssue,
  auth,
} = require('../helpers/factories');
const Project = require('../../src/models/Project');

useTestDatabase();

const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

describe('POST /api/projects', () => {
  it('lets an ADMIN create a project (key uppercased, default PENDING, creator is member)', async () => {
    const { user, token } = await createUserAndLogin(ROLES.ADMIN);

    const res = await request(app)
      .post('/api/projects')
      .set(auth(token))
      .send({ name: 'E-Commerce Platform', key: 'ecom', description: 'Shop rebuild' });

    expect(res.status).toBe(201);
    const { project } = res.body.data;
    expect(project).toMatchObject({
      name: 'E-Commerce Platform',
      key: 'ECOM',
      description: 'Shop rebuild',
      status: 'PENDING',
      memberCount: 1,
    });
    expect(project.createdBy._id).toBe(String(user._id));
    expect(project.members.map((m) => m._id)).toEqual([String(user._id)]);
    expect(project.issueCounter).toBeUndefined();
  });

  it('accepts an explicit status', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app)
      .post('/api/projects')
      .set(auth(token))
      .send({ name: 'Alpha', key: 'ALP', status: 'active' });
    expect(res.status).toBe(201);
    expect(res.body.data.project.status).toBe('ACTIVE');
  });

  it('returns 409 for a duplicate key in any case', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    await request(app)
      .post('/api/projects')
      .set(auth(token))
      .send({ name: 'First', key: 'ECOM' })
      .expect(201);

    const res = await request(app)
      .post('/api/projects')
      .set(auth(token))
      .send({ name: 'Second', key: 'ecom' });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Project key "ECOM" already exists');
  });

  it.each([ROLES.MANAGER, ROLES.MEMBER])('returns 403 for a %s', async (role) => {
    const { token } = await createUserAndLogin(role);
    const res = await request(app)
      .post('/api/projects')
      .set(auth(token))
      .send({ name: 'Alpha', key: 'ALP' });
    expect(res.status).toBe(403);
    expect(await Project.countDocuments()).toBe(0);
  });

  it.each([
    ['short name', { name: 'Al', key: 'ALP' }, 'name'],
    ['key with digits', { name: 'Alpha', key: 'AB1' }, 'key'],
    ['one-letter key', { name: 'Alpha', key: 'A' }, 'key'],
    ['too long key', { name: 'Alpha', key: 'ABCDEFGHIJK' }, 'key'],
    ['unknown status', { name: 'Alpha', key: 'ALP', status: 'OPEN' }, 'status'],
    ['missing key', { name: 'Alpha' }, 'key'],
  ])('returns 400 for %s', async (_label, body, field) => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app).post('/api/projects').set(auth(token)).send(body);
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe('GET /api/projects', () => {
  it('shows ADMIN every project and others only their own', async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin(ROLES.ADMIN);
    const { user: manager, token: managerToken } = await createUserAndLogin(ROLES.MANAGER);
    const { user: member, token: memberToken } = await createUserAndLogin(ROLES.MEMBER);

    await createProject({ createdBy: admin, members: [manager, member], name: 'Shared' });
    await createProject({ createdBy: admin, members: [manager], name: 'Managers only' });
    await createProject({ createdBy: admin, name: 'Admin only' });

    const names = async (token) => {
      const res = await request(app).get('/api/projects').set(auth(token));
      expect(res.status).toBe(200);
      return res.body.data.map((p) => p.name).sort();
    };

    expect(await names(adminToken)).toEqual(['Admin only', 'Managers only', 'Shared']);
    expect(await names(managerToken)).toEqual(['Managers only', 'Shared']);
    expect(await names(memberToken)).toEqual(['Shared']);
  });

  it('returns memberCount instead of the member list, and supports search/status/pagination', async () => {
    const { user: admin, token } = await createUserAndLogin(ROLES.ADMIN);
    const { user: other } = await createUser();
    await createProject({
      createdBy: admin,
      members: [other],
      name: 'Alpha',
      key: 'ALP',
      status: 'ACTIVE',
    });
    await createProject({ createdBy: admin, name: 'Beta', key: 'BET' });
    await createProject({ createdBy: admin, name: 'Gamma', key: 'GAM', status: 'ACTIVE' });

    const search = await request(app).get('/api/projects?search=bet').set(auth(token));
    expect(search.body.data.map((p) => p.key)).toEqual(['BET']);

    const searchByKey = await request(app).get('/api/projects?search=alp').set(auth(token));
    expect(searchByKey.body.data[0]).toMatchObject({ name: 'Alpha', memberCount: 2 });
    expect(searchByKey.body.data[0].members).toBeUndefined();

    const active = await request(app).get('/api/projects?status=ACTIVE').set(auth(token));
    expect(active.body.total).toBe(2);

    const paged = await request(app).get('/api/projects?limit=2&page=2').set(auth(token));
    expect(paged.body).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(paged.body.data).toHaveLength(1);
  });
});

describe('GET /api/projects/:projectId', () => {
  it('returns details with populated members for a member', async () => {
    const { user: admin } = await createUserAndLogin(ROLES.ADMIN);
    const { user: member, token } = await createUserAndLogin(ROLES.MEMBER);
    const project = await createProject({ createdBy: admin, members: [member] });

    const res = await request(app).get(`/api/projects/${project._id}`).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.project.memberCount).toBe(2);
    expect(res.body.data.project.members[0]).toEqual(
      expect.objectContaining({
        name: expect.any(String),
        email: expect.any(String),
        role: expect.any(String),
      }),
    );
  });

  it('returns 403 for a non-member', async () => {
    const { user: admin } = await createUserAndLogin(ROLES.ADMIN);
    const { token } = await createUserAndLogin(ROLES.MANAGER);
    const project = await createProject({ createdBy: admin });

    const res = await request(app).get(`/api/projects/${project._id}`).set(auth(token));
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('You are not a member of this project');
  });

  it('lets an ADMIN open any project', async () => {
    const { user: manager } = await createUser({ role: ROLES.MANAGER });
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const project = await createProject({ createdBy: manager });
    const res = await request(app).get(`/api/projects/${project._id}`).set(auth(token));
    expect(res.status).toBe(200);
  });

  it('returns 404 for an unknown project and 400 for an invalid id', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const unknown = await request(app).get(`/api/projects/${UNKNOWN_ID}`).set(auth(token));
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toBe('Project not found');

    const invalid = await request(app).get('/api/projects/abc').set(auth(token));
    expect(invalid.status).toBe(400);
  });
});

describe('PATCH /api/projects/:projectId', () => {
  it('lets an ADMIN update name, description and status', async () => {
    const { user: admin, token } = await createUserAndLogin(ROLES.ADMIN);
    const project = await createProject({ createdBy: admin, key: 'ECOM' });

    const res = await request(app)
      .patch(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ name: 'Renamed', description: 'New text', status: 'ON_HOLD' });

    expect(res.status).toBe(200);
    expect(res.body.data.project).toMatchObject({
      name: 'Renamed',
      description: 'New text',
      status: 'ON_HOLD',
      key: 'ECOM',
    });
  });

  it('returns 400 when the key is sent', async () => {
    const { user: admin, token } = await createUserAndLogin(ROLES.ADMIN);
    const project = await createProject({ createdBy: admin, key: 'ECOM' });

    const res = await request(app)
      .patch(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ key: 'SHOP' });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.message)).toContain('Project key cannot be changed');
    expect((await Project.findById(project._id)).key).toBe('ECOM');
  });

  it('returns 400 for an empty body', async () => {
    const { user: admin, token } = await createUserAndLogin(ROLES.ADMIN);
    const project = await createProject({ createdBy: admin });
    const res = await request(app).patch(`/api/projects/${project._id}`).set(auth(token)).send({});
    expect(res.status).toBe(400);
  });

  it('returns 403 for a MANAGER member and 404 for an unknown project', async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin(ROLES.ADMIN);
    const { user: manager, token } = await createUserAndLogin(ROLES.MANAGER);
    const project = await createProject({ createdBy: admin, members: [manager] });

    const forbidden = await request(app)
      .patch(`/api/projects/${project._id}`)
      .set(auth(token))
      .send({ name: 'Nope' });
    expect(forbidden.status).toBe(403);

    const unknown = await request(app)
      .patch(`/api/projects/${UNKNOWN_ID}`)
      .set(auth(adminToken))
      .send({ name: 'Nope' });
    expect(unknown.status).toBe(404);
  });
});

describe('project members', () => {
  let admin;
  let adminToken;
  let project;

  beforeEach(async () => {
    ({ user: admin, token: adminToken } = await createUserAndLogin(ROLES.ADMIN));
    project = await createProject({ createdBy: admin });
  });

  it('adds a member', async () => {
    const { user } = await createUser();
    const res = await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(auth(adminToken))
      .send({ userId: String(user._id) });

    expect(res.status).toBe(200);
    expect(res.body.data.project.memberCount).toBe(2);
    expect(res.body.data.project.members.map((m) => m._id)).toContain(String(user._id));
  });

  it('returns 409 when the user is already a member', async () => {
    const res = await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(auth(adminToken))
      .send({ userId: String(admin._id) });
    expect(res.status).toBe(409);
  });

  it('returns 404 for an unknown user or project', async () => {
    const { user } = await createUser();
    const unknownUser = await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(auth(adminToken))
      .send({ userId: UNKNOWN_ID });
    expect(unknownUser.status).toBe(404);
    expect(unknownUser.body.message).toBe('User not found');

    const unknownProject = await request(app)
      .post(`/api/projects/${UNKNOWN_ID}/members`)
      .set(auth(adminToken))
      .send({ userId: String(user._id) });
    expect(unknownProject.status).toBe(404);
  });

  it('returns 400 for an invalid userId and 403 for a non-ADMIN', async () => {
    const invalid = await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(auth(adminToken))
      .send({ userId: 'abc' });
    expect(invalid.status).toBe(400);

    const { user: manager, token } = await createUserAndLogin(ROLES.MANAGER);
    await Project.updateOne({ _id: project._id }, { $push: { members: manager._id } });
    const { user } = await createUser();
    const forbidden = await request(app)
      .post(`/api/projects/${project._id}/members`)
      .set(auth(token))
      .send({ userId: String(user._id) });
    expect(forbidden.status).toBe(403);
  });

  it('removes a member', async () => {
    const { user } = await createUser();
    await Project.updateOne({ _id: project._id }, { $push: { members: user._id } });

    const res = await request(app)
      .delete(`/api/projects/${project._id}/members/${user._id}`)
      .set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.project.memberCount).toBe(1);
  });

  it('returns 404 when removing a user who is not a member', async () => {
    const { user } = await createUser();
    const res = await request(app)
      .delete(`/api/projects/${project._id}/members/${user._id}`)
      .set(auth(adminToken));
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('User is not a member of this project');
  });

  it('returns 409 when the member still has assigned issues', async () => {
    const { user } = await createUser();
    await Project.updateOne({ _id: project._id }, { $push: { members: user._id } });
    await createIssue(adminToken, project._id, { assigneeId: String(user._id) });

    const res = await request(app)
      .delete(`/api/projects/${project._id}/members/${user._id}`)
      .set(auth(adminToken));
    expect(res.status).toBe(409);
    expect((await Project.findById(project._id)).hasMember(user._id)).toBe(true);
  });
});
