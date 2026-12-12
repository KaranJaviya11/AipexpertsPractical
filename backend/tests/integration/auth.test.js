const jwt = require('jsonwebtoken');
const { useTestDatabase } = require('../helpers/db');
const {
  app,
  request,
  ROLES,
  createUser,
  createUserAndLogin,
  auth,
  refreshCookieFrom,
} = require('../helpers/factories');
const Session = require('../../src/models/Session');
const User = require('../../src/models/User');

useTestDatabase();

const validUser = { name: 'John Doe', email: 'john@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('creates a MEMBER and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toMatchObject({
      name: 'John Doe',
      email: 'john@example.com',
      role: ROLES.MEMBER,
    });
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.tokenVersion).toBeUndefined();

    const stored = await User.findOne({ email: 'john@example.com' }).select('+password');
    expect(stored.password).not.toBe('secret123');
  });

  it('lowercases and trims the email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  John@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe('john@example.com');
  });

  it('returns 409 for an already registered email (any case)', async () => {
    await request(app).post('/api/auth/register').send(validUser).expect(201);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'JOHN@example.com' });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, message: 'Email is already registered' });
  });

  it('rejects a role field with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'role' })]),
    );
    expect(await User.countDocuments()).toBe(0);
  });

  it.each([
    ['missing name', { name: undefined }, 'name'],
    ['short name', { name: 'J' }, 'name'],
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['short password', { password: 'abc12' }, 'password'],
    ['password without number', { password: 'onlyletters' }, 'password'],
    ['password without letter', { password: '12345678' }, 'password'],
  ])('returns 400 for %s', async (_label, override, field) => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, ...override });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.map((e) => e.field)).toContain(field);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Malformed JSON in request body');
  });
});

describe('POST /api/auth/login', () => {
  it('returns an access token and sets an httpOnly refresh cookie', async () => {
    const { user, password } = await createUser({ email: 'jane@example.com' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ tokenType: 'Bearer', expiresIn: 300 });
    expect(typeof res.body.data.accessToken).toBe('string');
    expect(res.body.data.user._id).toBe(String(user._id));
    expect(res.body.data.user.password).toBeUndefined();

    const cookie = res.headers['set-cookie'].find((c) => c.startsWith('refreshToken='));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/auth/);
    expect(await Session.countDocuments({ user: user._id })).toBe(1);
  });

  it('returns the same 401 message for a wrong password and an unknown email', async () => {
    await createUser({ email: 'jane@example.com' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Wrong1234' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Wrong1234' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe('Invalid email or password');
    expect(unknownEmail.body.message).toBe('Invalid email or password');
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
  });

  it('returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'jane@example.com' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain('password');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { user, token } = await createUserAndLogin(ROLES.MANAGER);
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ _id: String(user._id), role: ROLES.MANAGER });
  });

  it('returns 401 without the Authorization header', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Access token is missing');
  });

  it('returns 401 for a garbage token', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('not.a.jwt'));
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid access token');
  });

  it('returns 401 for a token signed with another secret', async () => {
    const { user } = await createUser();
    const forged = jwt.sign(
      { sid: String(user._id), ver: 0 },
      'some-other-secret-that-is-long-enough!!',
      {
        subject: String(user._id),
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
      },
    );
    const res = await request(app).get('/api/auth/me').set(auth(forged));
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid access token');
  });

  it('returns 401 for an expired token', async () => {
    const { token } = await createUserAndLogin();
    const payload = jwt.decode(token);
    const expired = jwt.sign(
      { sid: payload.sid, ver: payload.ver, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_ACCESS_SECRET,
      { subject: payload.sub, issuer: payload.iss, audience: payload.aud },
    );
    const res = await request(app).get('/api/auth/me').set(auth(expired));
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Access token expired');
  });
});

describe('POST /api/auth/refresh', () => {
  it('rotates the refresh token and returns a working access token', async () => {
    const { user, cookies } = await createUserAndLogin();
    const oldCookie = refreshCookieFrom(cookies);

    const res = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);

    expect(res.status).toBe(200);
    const newCookie = refreshCookieFrom(res.headers['set-cookie']);
    expect(newCookie).toBeDefined();
    expect(newCookie).not.toBe(oldCookie);
    expect(await Session.countDocuments({ user: user._id })).toBe(1);

    const me = await request(app).get('/api/auth/me').set(auth(res.body.data.accessToken));
    expect(me.status).toBe(200);

    // The new cookie keeps working.
    const again = await request(app).post('/api/auth/refresh').set('Cookie', newCookie);
    expect(again.status).toBe(200);
  });

  it('returns 401 without a cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Refresh token is missing');
  });

  it('returns 401 for an unknown refresh token', async () => {
    const res = await request(app).post('/api/auth/refresh').set('Cookie', 'refreshToken=made-up');
    expect(res.status).toBe(401);
  });

  it('revokes the session when an old (rotated) token is reused', async () => {
    const { user, token, cookies } = await createUserAndLogin();
    const oldCookie = refreshCookieFrom(cookies);

    const first = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    expect(first.status).toBe(200);
    const newCookie = refreshCookieFrom(first.headers['set-cookie']);

    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', oldCookie);
    expect(reuse.status).toBe(401);
    expect(await Session.countDocuments({ user: user._id })).toBe(0);

    // Every token of that session stops working.
    const withNewCookie = await request(app).post('/api/auth/refresh').set('Cookie', newCookie);
    expect(withNewCookie.status).toBe(401);
    const me = await request(app).get('/api/auth/me').set(auth(token));
    expect(me.status).toBe(401);
    expect(me.body.message).toBe('Session has ended, please log in again');
  });
});

describe('POST /api/auth/logout', () => {
  it('ends only the current session', async () => {
    const { user } = await createUser({ email: 'multi@example.com' });
    const loginA = await request(app)
      .post('/api/auth/login')
      .send({ email: 'multi@example.com', password: 'Password123' });
    const loginB = await request(app)
      .post('/api/auth/login')
      .send({ email: 'multi@example.com', password: 'Password123' });
    const tokenA = loginA.body.data.accessToken;
    const tokenB = loginB.body.data.accessToken;

    const res = await request(app).post('/api/auth/logout').set(auth(tokenA));
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'].join(';')).toMatch(/refreshToken=;/);

    const meA = await request(app).get('/api/auth/me').set(auth(tokenA));
    expect(meA.status).toBe(401);
    expect(meA.body.message).toBe('Session has ended, please log in again');

    const meB = await request(app).get('/api/auth/me').set(auth(tokenB));
    expect(meB.status).toBe(200);
    expect(await Session.countDocuments({ user: user._id })).toBe(1);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout-all', () => {
  it('ends every session and invalidates all access tokens', async () => {
    const { user } = await createUser({ email: 'multi@example.com' });
    const creds = { email: 'multi@example.com', password: 'Password123' };
    const loginA = await request(app).post('/api/auth/login').send(creds);
    const loginB = await request(app).post('/api/auth/login').send(creds);

    const res = await request(app)
      .post('/api/auth/logout-all')
      .set(auth(loginA.body.data.accessToken));
    expect(res.status).toBe(200);
    expect(await Session.countDocuments({ user: user._id })).toBe(0);

    const meB = await request(app).get('/api/auth/me').set(auth(loginB.body.data.accessToken));
    expect(meB.status).toBe(401);

    const refreshB = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookieFrom(loginB.headers['set-cookie']));
    expect(refreshB.status).toBe(401);

    // Logging in again works.
    const again = await request(app).post('/api/auth/login').send(creds);
    expect(again.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set(auth(again.body.data.accessToken));
    expect(me.status).toBe(200);
  });
});

describe('misc', () => {
  it('GET /api/health reports the database as connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'ok', database: 'connected' });
  });

  it('returns 404 for an unknown route', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
