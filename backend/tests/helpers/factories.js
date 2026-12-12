const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Project = require('../../src/models/Project');
const { ROLES } = require('../../src/constants/enums');

const DEFAULT_PASSWORD = 'Password123';
const TEST_BCRYPT_ROUNDS = 4;

let counter = 0;
const nextId = () => {
  counter += 1;
  return counter;
};

/** 1 -> "A", 26 -> "Z", 27 -> "AA" (project keys may only contain letters). */
const toLetters = (n) => {
  let value = n;
  let letters = '';
  while (value > 0) {
    const rest = (value - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    value = Math.floor((value - 1) / 26);
  }
  return letters;
};

/**
 * Creates a user directly in the database. The password is hashed with a low bcrypt cost
 * to keep the suite fast; login still goes through the real API and bcrypt.compare.
 * (Hashing by the model itself is covered by the register tests.)
 */
const createUser = async ({
  role = ROLES.MEMBER,
  name,
  email,
  password = DEFAULT_PASSWORD,
} = {}) => {
  const n = nextId();
  const now = new Date();
  const user = new User({
    name: name ?? `${role.toLowerCase()} user ${n}`,
    email: email ?? `${role.toLowerCase()}${n}@test.com`,
    password: await bcrypt.hash(password, TEST_BCRYPT_ROUNDS),
    role,
    createdAt: now,
    updatedAt: now,
  });
  await user.validate();
  await User.collection.insertOne(user.toObject());
  return { user, password };
};

/** Logs in through the API. Returns the access token and the refresh cookie header. */
const login = async (email, password = DEFAULT_PASSWORD) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email}: ${res.status} ${res.body.message}`);
  }
  return { token: res.body.data.accessToken, cookies: res.headers['set-cookie'] };
};

/** Creates a user with the given role and logs them in. */
const createUserAndLogin = async (role = ROLES.MEMBER, overrides = {}) => {
  const { user, password } = await createUser({ role, ...overrides });
  const { token, cookies } = await login(user.email, password);
  return { user, token, cookies };
};

/** Creates a project directly in the database; createdBy is also the first member. */
const createProject = ({ createdBy, members = [], key, name, status } = {}) => {
  const n = nextId();
  const memberIds = [createdBy, ...members].filter(Boolean).map((u) => u._id ?? u);
  return Project.create({
    name: name ?? `Project ${n}`,
    key: key ?? `PR${toLetters(n)}`,
    createdBy: memberIds[0],
    members: [...new Set(memberIds.map(String))],
    ...(status ? { status } : {}),
  });
};

/** Creates an issue through the API so the key and activity are generated. */
const createIssue = async (token, projectId, body = {}) => {
  const res = await request(app)
    .post(`/api/projects/${projectId}/issues`)
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Sample issue', type: 'TASK', ...body });
  if (res.status !== 201) {
    throw new Error(`Issue creation failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data.issue;
};

/** Date string (YYYY-MM-DD, UTC) offset by the given number of days from today. */
const isoDay = (offsetDays = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

/** "refreshToken=<value>" from a Set-Cookie header list, ready to send as a Cookie header. */
const refreshCookieFrom = (setCookie = []) => {
  const cookie = setCookie.find((c) => c.startsWith('refreshToken='));
  return cookie ? cookie.split(';')[0] : undefined;
};

module.exports = {
  app,
  request,
  ROLES,
  DEFAULT_PASSWORD,
  createUser,
  login,
  createUserAndLogin,
  createProject,
  createIssue,
  isoDay,
  auth,
  refreshCookieFrom,
};
