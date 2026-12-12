/**
 * Test-only environment. Runs before each test file, before the app is required.
 * dotenv never overrides variables that are already set, so a local backend/.env
 * cannot point the tests at the development database.
 */
const TEST_DB_URI = 'mongodb://127.0.0.1:27017/mini_jira_test';

Object.assign(process.env, {
  NODE_ENV: 'test',
  CLIENT_URL: 'http://localhost:3000',
  // Both point at the test database; env.js picks MONGO_URI_TEST when NODE_ENV=test.
  MONGO_URI: TEST_DB_URI,
  MONGO_URI_TEST: TEST_DB_URI,
  JWT_ACCESS_SECRET: 'test-only-access-secret-that-is-at-least-32-chars-long',
  JWT_ACCESS_EXPIRES_IN: '5m',
  JWT_ISSUER: 'mini-jira-api',
  JWT_AUDIENCE: 'mini-jira-client',
  REFRESH_TOKEN_EXPIRES_IN: '7d',
  REFRESH_COOKIE_NAME: 'refreshToken',
  REFRESH_COOKIE_SECURE: 'false',
  REFRESH_COOKIE_SAMESITE: 'strict',
  COMMENT_EDIT_WINDOW_MINUTES: '20',
  LOG_LEVEL: 'error',
});
