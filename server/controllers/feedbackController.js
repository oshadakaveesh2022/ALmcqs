const Feedback = require('../models/Feedback');

// @desc    Submit feedback or complaint
// @route   POST /api/feedback
// @access  Private (Student)
exports.createFeedback = async (req, res, next) => {
  try {
    const { type, category, subject, message, rating } = req.body;

    const feedback = await Feedback.create({
      student: req.user._id,
      type,
      category: category || 'other',
      subject,
      message,
      // rating only makes sense for feedback
      rating: type === 'feedback' && rating ? Number(rating) : null,
    });

    return res.status(201).json({ success: true, feedback });
  } catch (error) {
    next(error);
  }
};

// @desc    Get my submissions (with admin replies)
// @route   GET /api/feedback/mine
// @access  Private (Student)
exports.getMyFeedback = async (req, res, next) => {
  try {
    const items = await Feedback.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({ success: true, items });
  } catch (error) {
    next(error);
  }
};

// @desc    List all feedback/complaints
// @route   GET /api/feedback?type=&status=
// @access  Private (Admin)
exports.getAllFeedback = async (req, res, next) => {
  try {
    const { type, status } = req.query;
    const filter = {};
    if (['feedback', 'complaint'].includes(type)) filter.type = type;
    if (['open', 'in_review', 'resolved'].includes(status)) filter.status = status;

    const [items, openCount] = await Promise.all([
      Feedback.find(filter)
        .populate('student', 'fullName email')
        .sort({ createdAt: -1 })
        .limit(200),
      Feedback.countDocuments({ status: 'open' }),
    ]);

    return res.status(200).json({ success: true, items, openCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Update status / reply
// @route   PATCH /api/feedback/:id
// @access  Private (Admin)
exports.updateFeedback = async (req, res, next) => {
  try {
    const { status, adminReply } = req.body;
    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found.' });
    }

    if (status) feedback.status = status;
    if (adminReply !== undefined) {
      feedback.adminReply = adminReply;
      feedback.repliedAt = adminReply ? new Date() : null;
    }
    await feedback.save();
    await feedback.populate('student', 'fullName email');

    return res.status(200).json({ success: true, feedback });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete feedback
// @route   DELETE /api/feedback/:id
// @access  Private (Admin)
exports.deleteFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found.' });
    }
    return res.status(200).json({ success: true, message: 'Feedback deleted.' });
  } catch (error) {
    next(error);
  }
};