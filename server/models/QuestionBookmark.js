const mongoose = require('mongoose');

const questionBookmarkSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
  },
  { timestamps: true },
);

questionBookmarkSchema.index({ student: 1, question: 1 }, { unique: true });

module.exports = mongoose.model('QuestionBookmark', questionBookmarkSchema);
