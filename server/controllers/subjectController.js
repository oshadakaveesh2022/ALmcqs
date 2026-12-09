const Subject = require('../models/Subject');
const Stream = require('../models/Stream');
const Lesson = require('../models/Lesson');
const Question = require('../models/Question');

// @desc    Get subjects (optionally filtered by stream)
// @route   GET /api/subjects
// @access  Public
exports.getSubjects = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.stream) filter.stream = req.query.stream;
    if (req.query.activeOnly === 'true') filter.isActive = true;

    const subjects = await Subject.find(filter)
      .populate('stream', 'name slug')
      .sort({ name: 1 })
      .lean();

    const lessonCounts = await Lesson.aggregate([
      { $group: { _id: '$subject', count: { $sum: 1 } } },
    ]);
    const questionCounts = await Question.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$subject', count: { $sum: 1 } } },
    ]);

    const lessonMap = {};
    lessonCounts.forEach((l) => (lessonMap[String(l._id)] = l.count));
    const questionMap = {};
    questionCounts.forEach((q) => (questionMap[String(q._id)] = q.count));

    const enriched = subjects.map((subj) => ({
      ...subj,
      lessonCount: lessonMap[String(subj._id)] || 0,
      questionCount: questionMap[String(subj._id)] || 0,
    }));

    return res.status(200).json({
      success: true,
      subjects: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a subject
// @route   POST /api/subjects
// @access  Admin
exports.createSubject = async (req, res, next) => {
  try {
    const { name, code, stream, description, isActive } = req.body;

    const streamExists = await Stream.findById(stream);
    if (!streamExists) {
      return res.status(404).json({
        success: false,
        message: 'A/L Stream not found.',
      });
    }

    const subject = await Subject.create({
      name,
      code: code || '',
      stream,
      description: description || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    const populated = await Subject.findById(subject._id).populate('stream', 'name slug');

    return res.status(201).json({
      success: true,
      message: 'Subject created successfully.',
      subject: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a subject
// @route   PUT /api/subjects/:id
// @access  Admin
exports.updateSubject = async (req, res, next) => {
  try {
    const { name, code, stream, description, isActive } = req.body;
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found.',
      });
    }

    if (name !== undefined) subject.name = name;
    if (code !== undefined) subject.code = code;
    if (stream !== undefined) subject.stream = stream;
    if (description !== undefined) subject.description = description;
    if (isActive !== undefined) subject.isActive = Boolean(isActive);

    await subject.save();
    const populated = await Subject.findById(subject._id).populate('stream', 'name slug');

    return res.status(200).json({
      success: true,
      message: 'Subject updated successfully.',
      subject: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a subject
// @route   DELETE /api/subjects/:id
// @access  Admin
exports.deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found.',
      });
    }

    const questionCount = await Question.countDocuments({ subject: subject._id });
    if (questionCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete subject with existing questions. Delete its questions first.',
      });
    }

    await Lesson.deleteMany({ subject: subject._id });
    await subject.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Subject deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
