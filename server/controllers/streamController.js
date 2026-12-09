const Stream = require('../models/Stream');
const Subject = require('../models/Subject');
const Lesson = require('../models/Lesson');
const Question = require('../models/Question');

// @desc    Get all streams
// @route   GET /api/streams
// @access  Public
exports.getStreams = async (req, res, next) => {
  try {
    const filter = req.query.activeOnly === 'true' ? { isActive: true } : {};
    const streams = await Stream.find(filter).sort({ order: 1, name: 1 }).lean();

    const subjectCounts = await Subject.aggregate([
      { $group: { _id: '$stream', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    subjectCounts.forEach((item) => {
      countMap[String(item._id)] = item.count;
    });

    const enriched = streams.map((s) => ({
      ...s,
      subjectCount: countMap[String(s._id)] || 0,
    }));

    return res.status(200).json({
      success: true,
      streams: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a stream
// @route   POST /api/streams
// @access  Admin
exports.createStream = async (req, res, next) => {
  try {
    const { name, description, order, isActive } = req.body;
    const stream = await Stream.create({
      name,
      description: description || '',
      order: order !== undefined ? Number(order) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return res.status(201).json({
      success: true,
      message: 'A/L Stream created successfully.',
      stream,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a stream
// @route   PUT /api/streams/:id
// @access  Admin
exports.updateStream = async (req, res, next) => {
  try {
    const { name, description, order, isActive } = req.body;
    const stream = await Stream.findById(req.params.id);

    if (!stream) {
      return res.status(404).json({
        success: false,
        message: 'Stream not found.',
      });
    }

    if (name !== undefined) stream.name = name;
    if (description !== undefined) stream.description = description;
    if (order !== undefined) stream.order = Number(order);
    if (isActive !== undefined) stream.isActive = Boolean(isActive);

    await stream.save();

    return res.status(200).json({
      success: true,
      message: 'Stream updated successfully.',
      stream,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a stream
// @route   DELETE /api/streams/:id
// @access  Admin
exports.deleteStream = async (req, res, next) => {
  try {
    const stream = await Stream.findById(req.params.id);
    if (!stream) {
      return res.status(404).json({
        success: false,
        message: 'Stream not found.',
      });
    }

    const subjectCount = await Subject.countDocuments({ stream: stream._id });
    if (subjectCount > 0) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete stream while subjects belong to it. Delete or reassign subjects first.',
      });
    }

    await Lesson.deleteMany({ stream: stream._id });
    await Question.deleteMany({ stream: stream._id });
    await stream.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Stream deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
