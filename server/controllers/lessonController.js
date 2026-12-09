const Lesson = require('../models/Lesson');
const Subject = require('../models/Subject');
const Question = require('../models/Question');
const clean = (list) =>
  [...new Set((Array.isArray(list) ? list : []).map((s) => String(s).trim()).filter(Boolean))];


// @desc    Get lessons (optionally filtered by stream or subject)
// @route   GET /api/lessons
// @access  Public
exports.getLessons = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.stream) filter.stream = req.query.stream;
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.activeOnly === 'true') filter.isActive = true;

    const lessons = await Lesson.find(filter)
      .populate('stream', 'name slug')
      .populate('subject', 'name code')
      .sort({ order: 1, title: 1 })
      .lean();

    const questionCounts = await Question.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$lesson', count: { $sum: 1 } } },
    ]);
    const qMap = {};
    questionCounts.forEach((q) => (qMap[String(q._id)] = q.count));

    const enriched = lessons.map((lesson) => ({
      ...lesson,
      questionCount: qMap[String(lesson._id)] || 0,
    }));

    return res.status(200).json({
      success: true,
      lessons: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a lesson
// @route   POST /api/lessons
// @access  Admin
exports.createLesson = async (req, res, next) => {
  try {
    const { title, stream, subject, description, order, isActive } = req.body;

    const subjectDoc = await Subject.findById(subject);
    if (!subjectDoc) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found.',
      });
    }

    const lesson = await Lesson.create({
      title,
      stream,
      subject,
      description: description || '',
      order: order !== undefined ? Number(order) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
            subTopics: clean(req.body.subTopics),
    });

    const populated = await Lesson.findById(lesson._id)
      .populate('stream', 'name slug')
      .populate('subject', 'name code');

    return res.status(201).json({
      success: true,
      message: 'Lesson created successfully.',
      lesson: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a lesson
// @route   PUT /api/lessons/:id
// @access  Admin
exports.updateLesson = async (req, res, next) => {
  try {
    const { title, stream, subject, description, order, isActive } = req.body;
    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found.',
      });
    }

    if (title !== undefined) lesson.title = title;
    if (stream !== undefined) lesson.stream = stream;
    if (subject !== undefined) lesson.subject = subject;
    if (description !== undefined) lesson.description = description;
    if (order !== undefined) lesson.order = Number(order);
    if (isActive !== undefined) lesson.isActive = Boolean(isActive);

    if (req.body.subTopics !== undefined) {
  const next = clean(req.body.subTopics);

  const used = await Question.exists({
    lesson: lesson._id,
    subTopic: { $exists: true, $nin: ['', ...next] },
  });

  if (used) {
    return res.status(400).json({
      success: false,
      message: 'You cannot remove or rename a sub-topic that has questions.',
    });
  }

  lesson.subTopics = next;
}
    await lesson.save();

    const populated = await Lesson.findById(lesson._id)
      .populate('stream', 'name slug')
      .populate('subject', 'name code');

    return res.status(200).json({
      success: true,
      message: 'Lesson updated successfully.',
      lesson: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a lesson
// @route   DELETE /api/lessons/:id
// @access  Admin
exports.deleteLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found.',
      });
    }

    const questionCount = await Question.countDocuments({ lesson: lesson._id });
    if (questionCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete lesson with existing questions. Delete its questions first.',
      });
    }

    await lesson.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
