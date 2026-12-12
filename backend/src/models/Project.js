const mongoose = require('mongoose');
const {
  PROJECT_STATUS,
  DEFAULT_PROJECT_STATUS,
  ISSUE_NUMBER_START,
} = require('../constants/enums');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    // Short code used in issue keys (ECOM -> ECOM-101). Unique and cannot be changed.
    key: {
      type: String,
      required: [true, 'Project key is required'],
      trim: true,
      uppercase: true,
      unique: true,
      match: [/^[A-Z]{2,10}$/, 'Project key must be 2-10 letters'],
      immutable: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(PROJECT_STATUS),
      default: DEFAULT_PROJECT_STATUS,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // Last issue number used in this project; increased atomically when an issue is created.
    issueCounter: {
      type: Number,
      default: ISSUE_NUMBER_START,
      min: ISSUE_NUMBER_START,
    },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        delete ret.issueCounter;
        return ret;
      },
    },
  },
);

projectSchema.index({ members: 1 });
projectSchema.index({ status: 1 });

/** True when the given user id is in the members list (works populated or not). */
projectSchema.methods.hasMember = function hasMember(userId) {
  return this.members.some((m) => String(m._id ?? m) === String(userId));
};

module.exports = mongoose.model('Project', projectSchema);
