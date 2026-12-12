const mongoose = require('mongoose');
const { ACTIVITY_ACTION } = require('../constants/enums');

/**
 * One row per important change on an issue. Written by the services after the
 * change succeeds. The readable sentence ("John changed status from TO DO to
 * IN PROGRESS") is built when activity is read, not stored.
 */
const activitySchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: Object.values(ACTIVITY_ACTION),
      required: true,
    },
    // Old and new values. Status/priority store the enum value; assignee stores the
    // user's name at the time of the change (null = unassigned).
    from: { type: String, default: null },
    to: { type: String, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

activitySchema.index({ issue: 1, createdAt: -1, _id: -1 });
activitySchema.index({ project: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
