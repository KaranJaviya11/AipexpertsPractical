/** Jest config. Tests share one MongoDB test database, so run them serially (--runInBand). */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  // Sets test-only env vars before any app module (and dotenv) is loaded.
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  testTimeout: 20000,
};
