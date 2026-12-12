const os = require('os');
const mongoose = require('mongoose');
const env = require('../../src/config/env');

/** Removes every document from every collection (indexes are kept). */
const clearDatabase = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
};

/**
 * Connects the app's default mongoose connection to the test database.
 *
 * The MongoDB driver loads the `os` module with a dynamic import(), which Jest's
 * CommonJS sandbox does not support (the handshake then fails with "Missing required
 * sub-document 'driver'"). Passing the os module as a runtime adapter avoids that.
 */
const connectTestDatabase = async () => {
  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000,
    runtimeAdapters: { os },
  });
  const dbName = mongoose.connection.name;
  if (!dbName.endsWith('_test')) {
    await mongoose.connection.close();
    throw new Error(`Refusing to run tests against database "${dbName}"`);
  }
};

/**
 * Registers Jest hooks for a test file: connect once, start each test with an empty
 * database, disconnect at the end.
 */
const useTestDatabase = () => {
  beforeAll(async () => {
    await connectTestDatabase();
    // Unique indexes are needed for duplicate-key checks.
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await clearDatabase();
    await mongoose.connection.close();
  });
};

module.exports = { useTestDatabase, clearDatabase };
