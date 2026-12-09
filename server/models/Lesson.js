const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: [160, 'Lesson title cannot exceed 160 characters'],
    },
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
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    subTopics: [{ type: String, trim: true, maxlength: 160 }],
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index({ title: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model('Lesson', lessonSchema);
