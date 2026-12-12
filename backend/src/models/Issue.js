const mongoose = require('mongoose');
const { ISSUE_TYPE, ISSUE_STATUS, ISSUE_PRIORITY } = require('../constants/enums');

const issueSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    // Number inside the project (101, 102, ...) taken from Project.issueCounter.
    issueNumber: {
      type: Number,
      required: true,
      immutable: true,
    },
    // Human-readable id, e.g. ECOM-101.
    key: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 3,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    type: {
      type: String,
      enum: Object.values(ISSUE_TYPE),
      required: [true, 'Issue type is required'],
    },
    status: {
      type: String,
      enum: Object.values(ISSUE_STATUS),
      default: ISSUE_STATUS.TODO,
    },
    priority: {
      type: String,
      enum: Object.values(ISSUE_PRIORITY),
      default: ISSUE_PRIORITY.MEDIUM,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

issueSchema.index({ project: 1, issueNumber: 1 }, { unique: true });
// Board columns and list sorted newest first (also used for cursor pagination).
issueSchema.index({ project: 1, status: 1, createdAt: -1, _id: -1 });
// Default issue list sort.
issueSchema.index({ project: 1, createdAt: -1, _id: -1 });
issueSchema.index({ project: 1, assignee: 1 });
issueSchema.index({ project: 1, priority: 1 });
issueSchema.index({ project: 1, type: 1 });
// Dashboard: open/overdue counts.
issueSchema.index({ status: 1, dueDate: 1 });

module.exports = mongoose.model('Issue', issueSchema);
