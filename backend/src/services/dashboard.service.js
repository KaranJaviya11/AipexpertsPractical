const Project = require('../models/Project');
const Issue = require('../models/Issue');
const { ROLES, PROJECT_STATUS, ISSUE_STATUS, ISSUE_PRIORITY } = require('../constants/enums');
const { startOfTodayUtc } = require('../utils/dates');

const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_TODAY_LIMIT = 10;
// Highest first, used to sort the due-today list.
const PRIORITY_RANK_DESC = [
  ISSUE_PRIORITY.CRITICAL,
  ISSUE_PRIORITY.HIGH,
  ISSUE_PRIORITY.MEDIUM,
  ISSUE_PRIORITY.LOW,
];

/** { KEY: 0, ... } for every value, then filled from $group results. */
const countsFor = (values, groups) => {
  const counts = Object.fromEntries(values.map((v) => [v, 0]));
  for (const { _id, count } of groups) {
    counts[_id] = count;
  }
  return counts;
};

/**
 * Dashboard numbers for the logged-in user.
 * ADMIN: every project. Others: only projects they are a member of.
 *
 * - openIssues: status is not DONE
 * - completedIssues: status is DONE
 * - overdueIssues: not DONE and the due date is before today (due today is not overdue)
 * - openByPriority: open issues counted per priority
 * - dueToday: open issues due today (count + up to 10, highest priority first)
 */
const getStats = async (user) => {
  const projectFilter = user.role === ROLES.ADMIN ? {} : { members: user._id };

  const [totalProjects, activeProjects, projectIds] = await Promise.all([
    Project.countDocuments(projectFilter),
    Project.countDocuments({ ...projectFilter, status: PROJECT_STATUS.ACTIVE }),
    user.role === ROLES.ADMIN ? null : Project.distinct('_id', projectFilter),
  ]);

  const issueMatch = projectIds ? { project: { $in: projectIds } } : {};
  const todayStart = startOfTodayUtc();
  const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
  const notDone = { status: { $ne: ISSUE_STATUS.DONE } };
  const dueTodayMatch = { ...notDone, dueDate: { $gte: todayStart, $lt: tomorrowStart } };

  const [result] = await Issue.aggregate([
    { $match: issueMatch },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        openByPriority: [{ $match: notDone }, { $group: { _id: '$priority', count: { $sum: 1 } } }],
        overdue: [
          { $match: { ...notDone, dueDate: { $ne: null, $lt: todayStart } } },
          { $count: 'count' },
        ],
        dueTodayCount: [{ $match: dueTodayMatch }, { $count: 'count' }],
        dueTodayIssues: [
          { $match: dueTodayMatch },
          { $addFields: { _rank: { $indexOfArray: [PRIORITY_RANK_DESC, '$priority'] } } },
          { $sort: { _rank: 1, createdAt: 1, _id: 1 } },
          { $limit: DUE_TODAY_LIMIT },
          {
            $project: {
              key: 1,
              title: 1,
              type: 1,
              status: 1,
              priority: 1,
              dueDate: 1,
              assignee: 1,
              project: 1,
            },
          },
        ],
      },
    },
  ]);

  const byStatus = countsFor(Object.values(ISSUE_STATUS), result.byStatus);
  const totalIssues = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const completedIssues = byStatus[ISSUE_STATUS.DONE];

  const dueTodayIssues = await Issue.populate(result.dueTodayIssues, [
    { path: 'assignee', select: 'name email' },
    { path: 'project', select: 'name key' },
  ]);

  return {
    totalProjects,
    activeProjects,
    totalIssues,
    openIssues: totalIssues - completedIssues,
    completedIssues,
    overdueIssues: result.overdue[0]?.count ?? 0,
    byStatus,
    openByPriority: countsFor(Object.values(ISSUE_PRIORITY), result.openByPriority),
    dueToday: {
      total: result.dueTodayCount[0]?.count ?? 0,
      issues: dueTodayIssues,
    },
  };
};

module.exports = { getStats };
