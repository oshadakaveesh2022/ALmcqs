const Question = require('../models/Question');
const QuestionBookmark = require('../models/QuestionBookmark');

exports.getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await QuestionBookmark.find({ student: req.user._id })
      .populate({
        path: 'question',
        match: { status: 'published' },
        select: 'questionText image options difficulty lesson stream subject',
        populate: [
          { path: 'lesson', select: 'title' },
          { path: 'stream', select: 'name' },
          { path: 'subject', select: 'name code' },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      bookmarks: bookmarks.filter((bookmark) => bookmark.question),
    });
  } catch (error) {
    next(error);
  }
};

exports.getBookmarkIds = async (req, res, next) => {
  try {
    const bookmarks = await QuestionBookmark.find({ student: req.user._id })
      .select('question')
      .lean();

    return res.status(200).json({
      success: true,
      questionIds: bookmarks.map((bookmark) => String(bookmark.question)),
    });
  } catch (error) {
    next(error);
  }
};

exports.addBookmark = async (req, res, next) => {
  try {
    const question = await Question.findOne({
      _id: req.params.questionId,
      status: 'published',
    }).select('_id');

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Published question not found.',
      });
    }

    await QuestionBookmark.updateOne(
      { student: req.user._id, question: question._id },
      { $setOnInsert: { student: req.user._id, question: question._id } },
      { upsert: true },
    );

    return res.status(200).json({ success: true, bookmarked: true });
  } catch (error) {
    next(error);
  }
};

exports.removeBookmark = async (req, res, next) => {
  try {
    await QuestionBookmark.deleteOne({
      student: req.user._id,
      question: req.params.questionId,
    });

    return res.status(200).json({ success: true, bookmarked: false });
  } catch (error) {
    next(error);
  }
};
