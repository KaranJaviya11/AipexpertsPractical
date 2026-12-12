const logger = require('../config/logger');
const Activity = require('../models/Activity');
const { getPagination } = require('../utils/pagination');
const { ACTIVITY_ACTION, LABELS } = require('../constants/enums');

const label = (value) => LABELS[value] ?? value;

/**
 * Saves activity rows. Never throws: the change itself already succeeded, so a
 * failure here is written to the error log and the request still returns success.
 *
 * @param {Array<{issue, project, actor, action, from?, to?}>} entries
 */
const recordActivities = async (entries) => {
  if (!entries.length) {
    return;
  }
  try {
    await Activity.insertMany(entries, { ordered: false });
  } catch (err) {
    logger.error('Failed to record issue activity', {
      message: err.message,
      stack: err.stack,
      entries: entries.map(({ issue, action }) => ({ issue: String(issue), action })),
    });
  }
};

/** Builds the readable sentence for one activity row. */
const buildMessage = (activity, issueKey) => {
  const who = activity.actor?.name ?? 'Deleted user';
  switch (activity.action) {
    case ACTIVITY_ACTION.ISSUE_CREATED:
      return `${who} created ${issueKey}`;
    case ACTIVITY_ACTION.ASSIGNEE_CHANGED:
      if (!activity.to) {
        return `${who} unassigned ${issueKey}`;
      }
      return `${who} assigned ${issueKey} to ${activity.to}`;
    case ACTIVITY_ACTION.PRIORITY_CHANGED:
      return `${who} changed priority from ${label(activity.from)} to ${label(activity.to)}`;
    case ACTIVITY_ACTION.STATUS_CHANGED:
      return `${who} changed ${issueKey} status from ${label(activity.from)} to ${label(activity.to)}`;
    case ACTIVITY_ACTION.COMMENT_ADDED:
      return `${who} added a comment`;
    default:
      return `${who} updated ${issueKey}`;
  }
};

/** Paginated activity of one issue, newest first, each row with a message. */
const listIssueActivity = async (issue, { page, limit }) => {
  const filter = { issue: issue._id };
  const { skip } = getPagination({ page, limit });

  const [rows, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'name email')
      .lean(),
    Activity.countDocuments(filter),
  ]);

  const data = rows.map((row) => ({
    _id: row._id,
    action: row.action,
    from: row.from,
    to: row.to,
    actor: row.actor,
    message: buildMessage(row, issue.key),
    createdAt: row.createdAt,
  }));

  return { data, page, limit, total };
};

const deleteIssueActivity = (issueId) => Activity.deleteMany({ issue: issueId });

module.exports = { recordActivities, buildMessage, listIssueActivity, deleteIssueActivity };
