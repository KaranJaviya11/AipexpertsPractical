/**
 * Seeds the database. Safe to run more than once.
 *
 * Currently: the ADMIN account from SEED_ADMIN_* in .env.
 * Sample projects, issues and comments are added to this same script in a later phase.
 *
 * Usage: npm run seed
 */
const env = require('../src/config/env');
const logger = require('../src/config/logger');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const { ROLES } = require('../src/constants/enums');

const seedAdmin = async () => {
  const { name, email, password } = env.seedAdmin;
  if (!email || !password) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    logger.info(`Admin already exists (${existing.email}), role: ${existing.role}. Skipped.`);
    return existing;
  }

  const admin = await User.create({ name, email, password, role: ROLES.ADMIN });
  logger.info(`Admin created: ${admin.email}`);
  return admin;
};

const run = async () => {
  let exitCode = 0;
  try {
    await connectDB();
    await seedAdmin();
  } catch (err) {
    logger.error('Seeding failed', { message: err.message, stack: err.stack });
    exitCode = 1;
  } finally {
    await disconnectDB();
  }
  process.exit(exitCode);
};

run();
