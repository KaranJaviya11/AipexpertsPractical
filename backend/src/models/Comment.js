const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
      immutable: true,
    },
    // Stored so access checks do not need to load the issue first.
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      immutable: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    content: {
      type: String,
      required: [true, 'Comment cannot be empty'],
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    // Set when the author edits the comment; null if never edited.
    editedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

// Comments of an issue, oldest first.
commentSchema.index({ issue: 1, createdAt: 1, _id: 1 });

module.exports = mongoose.model('Comment', commentSchema);
