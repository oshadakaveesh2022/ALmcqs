const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    stream: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Stream',
      required: [true, 'A/L Stream is required'],
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: [true, 'Lesson is required'],
    },
    subTopic: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    image: {
      type: String,
      default: '',
    },
    options: {
      type: [String],
      required: [true, 'Four answer options are required'],
      validate: {
        validator: function (arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 4 &&
            arr.every((opt) => typeof opt === 'string' && opt.trim().length > 0)
          );
        },
        message: 'Exactly four non-empty answer options are required',
      },
    },
    correctAnswer: {
      type: Number,
      required: [true, 'Correct answer index (0-3) is required'],
      min: [0, 'Correct answer must be between 0 and 3'],
      max: [3, 'Correct answer must be between 0 and 3'],
    },
    explanation: {
      type: String,
      required: [true, 'Detailed explanation is required'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ stream: 1, subject: 1, lesson: 1, status: 1 });

module.exports = mongoose.model('Question', questionSchema);
