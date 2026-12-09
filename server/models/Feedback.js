const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['feedback', 'complaint'], required: true },
    category: {
      type: String,
      enum: ['question_error', 'app_bug', 'content_request', 'account', 'other'],
      default: 'other',
    },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    // Optional 1-5 rating (feedback only)
    rating: { type: Number, min: 1, max: 5, default: null },
    status: { type: String, enum: ['open', 'in_review', 'resolved'], default: 'open' },
    adminReply: { type: String, trim: true, maxlength: 2000, default: '' },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

feedbackSchema.index({ student: 1, createdAt: -1 });
feedbackSchema.index({ status: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('Feedback', feedbackSchema);