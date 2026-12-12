const mongoose = require('mongoose');
const Issue = require('../models/Issue');
const escapeRegex = require('../utils/escapeRegex');
const { getPagination, encodeCursor, decodeCursor } = require('../utils/pagination');
const { ISSUE_STATUS, ISSUE_PRIORITY } = require('../constants/enums');
const { getAccessibleProject } = require('./projectAccess.service');

const { ObjectId } = mongoose.Types;

const USER_FIELDS = 'name email role';
const LIST_POPULATE = [
  { path: 'assignee', select: USER_FIELDS },
  { path: 'reporter', select: USER_FIELDS },
];
// Fields a board card needs.
const BOARD_FIELDS = 'key title type status priority assignee dueDate createdAt updatedAt';

// Lowest to highest, so sorting by priority uses this order instead of A-Z.
const PRIORITY_ORDER = [
  ISSUE_PRIORITY.LOW,
  ISSUE_PRIORITY.MEDIUM,
  ISSUE_PRIORITY.HIGH,
  ISSUE_PRIORITY.CRITICAL,
];

/**
 * Builds the Mongo filter from search and filters. Ids are cast to ObjectId
 * because the list uses an aggregation (which does not cast automatically).
 */
const buildIssueFilter = (projectId, { search, status, priority, type, assignee }) => {
  const filter = { project: new ObjectId(String(projectId)) };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ key: pattern }, { title: pattern }, { description: pattern }];
  }
  if (status) {
    filter.status = status;
  }
  if (priority) {
    filter.priority = priority;
  }
  if (type) {
    filter.type = type;
  }
  if (assignee === 'unassigned') {
    filter.assignee = null;
  } else if (assignee) {
    filter.assignee = new ObjectId(assignee);
  }

  return filter;
};

/**
 * Sort stages for the list. Priority sorts by rank (LOW < ... < CRITICAL).
 * Issues without a due date always go last when sorting by due date.
 * _id is the final tie-breaker so pages never overlap.
 */
const buildSortStages = (sortBy, order) => {
  const direction = order === 'asc' ? 1 : -1;

  if (sortBy === 'priority') {
    return [
      { $addFields: { _priorityRank: { $indexOfArray: [PRIORITY_ORDER, '$priority'] } } },
      { $sort: { _priorityRank: direction, _id: direction } },
    ];
  }
  if (sortBy === 'dueDate') {
    return [
      { $addFields: { _noDueDate: { $cond: [{ $eq: ['$dueDate', null] }, 1, 0] } } },
      { $sort: { _noDueDate: 1, dueDate: direction, _id: direction } },
    ];
  }
  return [{ $sort: { [sortBy]: direction, _id: direction } }];
};

/** Page-based issue list with search, filters and sorting. */
const listIssues = async (projectId, query, user) => {
  const project = await getAccessibleProject(projectId, user);
  const { sortBy, order, page, limit } = query;
  const filter = buildIssueFilter(project._id, query);
  const { skip } = getPagination({ page, limit });

  const [rows, total] = await Promise.all([
    Issue.aggregate([
      { $match: filter },
      ...buildSortStages(sortBy, order),
      { $skip: skip },
      { $limit: limit },
      { $project: { _priorityRank: 0, _noDueDate: 0, __v: 0 } },
    ]),
    Issue.countDocuments(filter),
  ]);

  const data = await Issue.populate(rows, LIST_POPULATE);
  return { data, page, limit, total };
};

/**
 * One board column, newest first, using keyset (cursor) pagination on
 * (createdAt, _id). Moving issues between columns does not change createdAt,
 * so scrolling never skips or repeats an issue.
 */
const getColumn = async (baseFilter, status, { cursor, limit }) => {
  const columnFilter = { ...baseFilter, status };
  const pageFilter = { ...columnFilter };

  if (cursor) {
    const { createdAt, id } = decodeCursor(cursor);
    const after = [
      { createdAt: { $lt: createdAt } },
      { createdAt, _id: { $lt: new ObjectId(id) } },
    ];
    // Keep the search $or (if any) and add the cursor condition alongside it.
    pageFilter.$and = [...(pageFilter.$and ?? []), { $or: after }];
  }

  const [rows, total] = await Promise.all([
    Issue.find(pageFilter)
      .select(BOARD_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .populate('assignee', 'name email')
      .lean(),
    Issue.countDocuments(columnFilter),
  ]);

  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;

  return {
    status,
    total,
    data,
    hasMore,
    nextCursor: hasMore ? encodeCursor(data[data.length - 1]) : null,
  };
};

/**
 * Without status: first page of every column.
 * With status (and optional cursor): the next page of that column only.
 */
const getBoard = async (projectId, query, user) => {
  const project = await getAccessibleProject(projectId, user);
  const { status, cursor, limit, ...filters } = query;
  const baseFilter = buildIssueFilter(project._id, filters);

  const statuses = status ? [status] : Object.values(ISSUE_STATUS);
  const columns = await Promise.all(
    statuses.map((s) => getColumn(baseFilter, s, { cursor, limit })),
  );

  return { columns };
};

module.exports = { listIssues, getBoard };
