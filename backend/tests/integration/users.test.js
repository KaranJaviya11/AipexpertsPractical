const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUser,
  createUserAndLogin,
  login,
  auth,
  refreshCookieFrom,
} = require('../helpers/factories');
const Session = require('../../src/models/Session');

useTestDatabase();

describe('GET /api/users', () => {
  it.each([ROLES.ADMIN, ROLES.MANAGER])('%s can list users without passwords', async (role) => {
    const { token } = await createUserAndLogin(role);
    await createUser();

    const res = await request(app).get('/api/users').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, page: 1, limit: 20, total: 2, totalPages: 1 });
    expect(res.body.data).toHaveLength(2);
    res.body.data.forEach((user) => {
      expect(user.password).toBeUndefined();
      expect(user.tokenVersion).toBeUndefined();
    });
  });

  it('returns 403 for a MEMBER', async () => {
    const { token } = await createUserAndLogin(ROLES.MEMBER);
    const res = await request(app).get('/api/users').set(auth(token));
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('searches by name or email (case-insensitive) and filters by role', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    await createUser({ name: 'John Smith', email: 'john@example.com' });
    await createUser({ name: 'Mary', email: 'mary.johnson@example.com', role: ROLES.MANAGER });
    await createUser({ name: 'Bob', email: 'bob@example.com' });

    const search = await request(app).get('/api/users?search=JOHN').set(auth(token));
    expect(search.status).toBe(200);
    expect(search.body.data.map((u) => u.name).sort()).toEqual(['John Smith', 'Mary']);

    const byRole = await request(app).get('/api/users?search=john&role=manager').set(auth(token));
    expect(byRole.body.data.map((u) => u.name)).toEqual(['Mary']);
  });

  it('treats regex characters in search literally', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    await createUser({ name: 'Plain Name' });
    const res = await request(app).get('/api/users?search=.*').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('paginates', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    for (let i = 0; i < 4; i += 1) {
      await createUser();
    }

    const page1 = await request(app).get('/api/users?page=1&limit=2').set(auth(token));
    const page3 = await request(app).get('/api/users?page=3&limit=2').set(auth(token));

    expect(page1.body).toMatchObject({ page: 1, limit: 2, total: 5, totalPages: 3 });
    expect(page1.body.data).toHaveLength(2);
    expect(page3.body.data).toHaveLength(1);

    const ids = [...page1.body.data, ...page3.body.data].map((u) => u._id);
    expect(new Set(ids).size).toBe(3);
  });

  it.each([
    ['role=OWNER', 'role'],
    ['page=0', 'page'],
    ['limit=101', 'limit'],
    ['unknown=1', 'unknown'],
  ])('returns 400 for invalid query %s', async (query, field) => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app).get(`/api/users?${query}`).set(auth(token));
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });
});

describe('PATCH /api/users/:userId/role', () => {
  it('lets an ADMIN change a role and logs the user out everywhere', async () => {
    const { token: adminToken } = await createUserAndLogin(ROLES.ADMIN);
    const { user, token: oldToken, cookies } = await createUserAndLogin(ROLES.MEMBER);

    const res = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(auth(adminToken))
      .send({ role: 'manager' });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ _id: String(user._id), role: ROLES.MANAGER });
    expect(await Session.countDocuments({ user: user._id })).toBe(0);

    const me = await request(app).get('/api/auth/me').set(auth(oldToken));
    expect(me.status).toBe(401);
    const refresh = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookieFrom(cookies));
    expect(refresh.status).toBe(401);

    // A fresh login carries the new role.
    const { token: newToken } = await login(user.email);
    const meAgain = await request(app).get('/api/auth/me').set(auth(newToken));
    expect(meAgain.body.data.user.role).toBe(ROLES.MANAGER);
  });

  it('keeps sessions when the role does not change', async () => {
    const { token: adminToken } = await createUserAndLogin(ROLES.ADMIN);
    const { user, token } = await createUserAndLogin(ROLES.MEMBER);

    const res = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(auth(adminToken))
      .send({ role: ROLES.MEMBER });

    expect(res.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set(auth(token));
    expect(me.status).toBe(200);
  });

  it.each([ROLES.MANAGER, ROLES.MEMBER])('returns 403 for a %s', async (role) => {
    const { token } = await createUserAndLogin(role);
    const { user } = await createUser();
    const res = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(auth(token))
      .send({ role: ROLES.ADMIN });
    expect(res.status).toBe(403);
  });

  it('returns 400 when an ADMIN changes their own role', async () => {
    const { user, token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(auth(token))
      .send({ role: ROLES.MEMBER });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('You cannot change your own role');
  });

  it('returns 404 for an unknown user', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app)
      .patch('/api/users/64b7f0c2a1b2c3d4e5f60718/role')
      .set(auth(token))
      .send({ role: ROLES.MANAGER });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('User not found');
  });

  it('returns 400 for an invalid id', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const res = await request(app)
      .patch('/api/users/123/role')
      .set(auth(token))
      .send({ role: ROLES.MANAGER });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain('userId');
  });

  it('returns 400 for an unknown role', async () => {
    const { token } = await createUserAndLogin(ROLES.ADMIN);
    const { user } = await createUser();
    const res = await request(app)
      .patch(`/api/users/${user._id}/role`)
      .set(auth(token))
      .send({ role: 'SUPERUSER' });
    expect(res.status).toBe(400);
  });
});
