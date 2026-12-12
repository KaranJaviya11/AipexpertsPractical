/**
 * Seeds the database in one go. Safe to run more than once:
 * - users are created only if their email does not exist yet
 * - a sample project (with its issues and comments) is skipped if its key already exists
 *
 * Creates:
 * - the ADMIN from SEED_ADMIN_* in .env
 * - 1 MANAGER and 4 MEMBERs (password SEED_USER_PASSWORD)
 * - 3 projects with issues in every status, priority and type, assignees, due dates
 *   (overdue, today, future, none), comments, and the matching activity history
 *
 * Issues, status/priority changes and comments go through the same services as the API,
 * so issue keys and activity history are generated exactly as in real use.
 *
 * Usage: npm run seed
 */
const env = require('../src/config/env');
const logger = require('../src/config/logger');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const issueService = require('../src/services/issue.service');
const commentService = require('../src/services/comment.service');
const { startOfTodayUtc } = require('../src/utils/dates');
const { ROLES, PROJECT_STATUS, ISSUE_STATUS } = require('../src/constants/enums');

const DAY_MS = 24 * 60 * 60 * 1000;
const dueIn = (days) =>
  days === null ? null : new Date(startOfTodayUtc().getTime() + days * DAY_MS);

// Order an issue moves through on the board.
const STATUS_PATH = [
  ISSUE_STATUS.TODO,
  ISSUE_STATUS.IN_PROGRESS,
  ISSUE_STATUS.IN_REVIEW,
  ISSUE_STATUS.DONE,
];

const SAMPLE_USERS = [
  { ref: 'mia', name: 'Mia Manager', email: 'mia.manager@example.com', role: ROLES.MANAGER },
  { ref: 'john', name: 'John Doe', email: 'john@example.com', role: ROLES.MEMBER },
  { ref: 'sarah', name: 'Sarah Lee', email: 'sarah@example.com', role: ROLES.MEMBER },
  { ref: 'alex', name: 'Alex Kim', email: 'alex@example.com', role: ROLES.MEMBER },
  { ref: 'priya', name: 'Priya Shah', email: 'priya@example.com', role: ROLES.MEMBER },
];

/*
 * Issue fields: title, type, priority, reporter, assignee (or null), status (final),
 * due (days from today, negative = past, null = none), description, raise (priority
 * later changed to this value by the manager), comments [[userRef, text], ...].
 */
const SAMPLE_PROJECTS = [
  {
    name: 'E-Commerce Platform',
    key: 'ECOM',
    description: 'Customer-facing online store: catalogue, cart, checkout and payments.',
    status: PROJECT_STATUS.ACTIVE,
    members: ['mia', 'john', 'sarah', 'alex'],
    issues: [
      {
        title: 'Fix login issue',
        type: 'BUG',
        priority: 'HIGH',
        reporter: 'mia',
        assignee: 'john',
        status: 'IN_PROGRESS',
        due: 0,
        description: 'Users with valid credentials sometimes get "Invalid password".',
        comments: [
          ['john', 'I have identified the root cause.'],
          ['sarah', 'Can you fix this before the next release?'],
          ['john', 'Yes, I will complete it today.'],
        ],
      },
      {
        title: 'Add product search',
        type: 'STORY',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'sarah',
        status: 'TODO',
        due: 7,
        description: 'Search products by name, category and SKU with typo tolerance.',
      },
      {
        title: 'API changes for cart service',
        type: 'TASK',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'alex',
        status: 'IN_PROGRESS',
        due: 3,
        raise: 'HIGH',
      },
      {
        title: 'Review payment flow',
        type: 'TASK',
        priority: 'CRITICAL',
        reporter: 'mia',
        assignee: 'john',
        status: 'IN_REVIEW',
        due: -2,
        description: 'Security review of the card payment flow before go-live.',
        comments: [['mia', 'Please include the 3-D Secure fallback in the review.']],
      },
      {
        title: 'Update header UI',
        type: 'TASK',
        priority: 'LOW',
        reporter: 'sarah',
        assignee: 'sarah',
        status: 'DONE',
        due: -5,
      },
      {
        title: 'Fix checkout validation',
        type: 'BUG',
        priority: 'HIGH',
        reporter: 'john',
        assignee: 'john',
        status: 'IN_PROGRESS',
        due: -1,
        description: 'Postal code field accepts letters for countries that use digits only.',
      },
      {
        title: 'Review checkout page copy',
        type: 'TASK',
        priority: 'LOW',
        reporter: 'mia',
        assignee: 'alex',
        status: 'IN_REVIEW',
        due: 2,
      },
      {
        title: 'Fix header alignment on Safari',
        type: 'BUG',
        priority: 'MEDIUM',
        reporter: 'alex',
        assignee: 'alex',
        status: 'DONE',
        due: null,
      },
      {
        title: 'Wishlist feature',
        type: 'STORY',
        priority: 'LOW',
        reporter: 'mia',
        assignee: null,
        status: 'TODO',
        due: 21,
        description: 'Logged-in users can save products to a wishlist.',
      },
      {
        title: 'Order confirmation email',
        type: 'STORY',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'sarah',
        status: 'DONE',
        due: -3,
        comments: [['sarah', 'Template approved by marketing.']],
      },
      {
        title: 'Coupon codes at checkout',
        type: 'STORY',
        priority: 'HIGH',
        reporter: 'mia',
        assignee: 'john',
        status: 'TODO',
        due: 10,
      },
      {
        title: 'Cart total rounding error',
        type: 'BUG',
        priority: 'CRITICAL',
        reporter: 'sarah',
        assignee: null,
        status: 'TODO',
        due: 0,
        description: 'Totals with 3+ discounted items are off by 0.01.',
        comments: [['sarah', 'Reproducible with the sample cart in staging.']],
      },
      {
        title: 'Load test product listing',
        type: 'TASK',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'alex',
        status: 'TODO',
        due: -4,
      },
      {
        title: 'Guest checkout',
        type: 'STORY',
        priority: 'HIGH',
        reporter: 'mia',
        assignee: 'sarah',
        status: 'IN_PROGRESS',
        due: 5,
      },
    ],
  },
  {
    name: 'Mobile App',
    key: 'MOB',
    description: 'iOS and Android shopping app.',
    status: PROJECT_STATUS.ACTIVE,
    members: ['mia', 'alex', 'priya'],
    issues: [
      {
        title: 'Push notifications for order status',
        type: 'STORY',
        priority: 'HIGH',
        reporter: 'mia',
        assignee: 'priya',
        status: 'IN_PROGRESS',
        due: 4,
      },
      {
        title: 'App crashes on Android 12 launch',
        type: 'BUG',
        priority: 'CRITICAL',
        reporter: 'priya',
        assignee: 'priya',
        status: 'IN_REVIEW',
        due: -1,
        comments: [
          ['priya', 'Caused by a missing notification channel. Fix is in review.'],
          ['mia', 'Thanks, please ship it in the hotfix build.'],
        ],
      },
      {
        title: 'Dark mode',
        type: 'STORY',
        priority: 'LOW',
        reporter: 'mia',
        assignee: null,
        status: 'TODO',
        due: null,
      },
      {
        title: 'Biometric login',
        type: 'STORY',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'alex',
        status: 'TODO',
        due: 14,
        raise: 'HIGH',
      },
      {
        title: 'Upgrade React Native',
        type: 'TASK',
        priority: 'MEDIUM',
        reporter: 'alex',
        assignee: 'alex',
        status: 'DONE',
        due: -7,
      },
      {
        title: 'Image caching on product list',
        type: 'TASK',
        priority: 'MEDIUM',
        reporter: 'mia',
        assignee: 'priya',
        status: 'TODO',
        due: 0,
      },
    ],
  },
  {
    name: 'HR Portal',
    key: 'HRP',
    description: 'Internal portal for leave requests and payslips.',
    status: PROJECT_STATUS.PENDING,
    members: ['priya'],
    issues: [
      {
        title: 'Leave request form',
        type: 'STORY',
        priority: 'MEDIUM',
        reporter: 'admin',
        assignee: 'priya',
        status: 'TODO',
        due: 30,
      },
      {
        title: 'Payslip PDF download',
        type: 'STORY',
        priority: 'LOW',
        reporter: 'admin',
        assignee: null,
        status: 'TODO',
        due: null,
      },
    ],
  },
];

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

/** Returns { ref: userDoc } for the admin and every sample user. */
const seedUsers = async (admin) => {
  if (!env.seedUserPassword) {
    throw new Error('SEED_USER_PASSWORD must be set in .env');
  }

  const users = { admin };
  let created = 0;
  for (const { ref, name, email, role } of SAMPLE_USERS) {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, role, password: env.seedUserPassword });
      created += 1;
    }
    users[ref] = user;
  }
  logger.info(`Sample users: ${created} created, ${SAMPLE_USERS.length - created} already existed`);
  return users;
};

/** Creates one issue and replays its history (priority raise, status moves, comments). */
const seedIssue = async (project, spec, users) => {
  const reporter = users[spec.reporter];
  const assignee = spec.assignee ? users[spec.assignee] : null;
  // The person who works on the issue moves it across the board; unassigned -> manager.
  const mover = assignee ?? users.mia ?? users.admin;

  const issue = await issueService.createIssue(
    project._id,
    {
      title: spec.title,
      type: spec.type,
      priority: spec.priority,
      description: spec.description ?? '',
      assigneeId: assignee ? String(assignee._id) : null,
      dueDate: dueIn(spec.due),
    },
    reporter,
  );

  if (spec.raise) {
    await issueService.updateIssue(issue._id, { priority: spec.raise }, users.mia);
  }

  for (const status of STATUS_PATH.slice(1, STATUS_PATH.indexOf(spec.status) + 1)) {
    await issueService.updateIssue(issue._id, { status }, mover);
  }

  for (const [userRef, text] of spec.comments ?? []) {
    await commentService.addComment(issue._id, text, users[userRef]);
  }
};

const seedProjects = async (users) => {
  for (const spec of SAMPLE_PROJECTS) {
    if (await Project.exists({ key: spec.key })) {
      logger.info(`Project ${spec.key} already exists. Skipped with its issues.`);
      continue;
    }

    const project = await Project.create({
      name: spec.name,
      key: spec.key,
      description: spec.description,
      status: spec.status,
      createdBy: users.admin._id,
      members: [users.admin._id, ...spec.members.map((ref) => users[ref]._id)],
    });

    for (const issueSpec of spec.issues) {
      await seedIssue(project, issueSpec, users);
    }
    logger.info(`Project ${spec.key} created with ${spec.issues.length} issues`);
  }
};

const run = async () => {
  let exitCode = 0;
  try {
    await connectDB();
    const admin = await seedAdmin();
    const users = await seedUsers(admin);
    await seedProjects(users);
    logger.info('Seeding finished');
  } catch (err) {
    logger.error('Seeding failed', { message: err.message, stack: err.stack });
    exitCode = 1;
  } finally {
    await disconnectDB();
  }
  process.exit(exitCode);
};

run();
