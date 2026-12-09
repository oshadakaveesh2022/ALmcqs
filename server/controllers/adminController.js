const User = require('../models/User');
const QuizAttempt = require('../models/QuizAttempt');

// @desc    Get all students with stats
// @route   GET /api/admin/students
// @access  Admin
exports.getStudents = async (req, res, next) => {
  try {
    const { search, stream } = req.query;
    const filter = { role: 'student' };

    if (stream) filter.stream = stream;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const students = await User.find(filter)
      .populate('stream', 'name')
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const attemptStats = await QuizAttempt.aggregate([
      { $match: { status: 'submitted' } },
      {
        $group: {
          _id: '$student',
          quizCount: { $sum: 1 },
          avgScore: { $avg: '$percentage' },
        },
      },
    ]);

    const statMap = new Map();
    attemptStats.forEach((s) =>
      statMap.set(String(s._id), {
        quizCount: s.quizCount,
        avgScore: Math.round(s.avgScore * 10) / 10,
      })
    );

    const enriched = students.map((st) => {
      const stats = statMap.get(String(st._id)) || { quizCount: 0, avgScore: 0 };
      return {
        ...st,
        quizCount: stats.quizCount,
        avgScore: stats.avgScore,
      };
    });

    return res.status(200).json({
      success: true,
      students: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle student active status
// @route   PATCH /api/admin/students/:id/status
// @access  Admin
exports.toggleStudentStatus = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.',
      });
    }

    student.isActive = !student.isActive;
    await student.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: `Student ${student.isActive ? 'activated' : 'deactivated'} successfully.`,
      student: {
        _id: student._id,
        isActive: student.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all quiz attempts across platform (Admin)
// @route   GET /api/admin/quiz-attempts
// @access  Admin
exports.getAllQuizAttempts = async (req, res, next) => {
  try {
    const { stream, subject } = req.query;
    const filter = { status: 'submitted' };
    if (stream) filter.stream = stream;
    if (subject) filter.subject = subject;

    const attempts = await QuizAttempt.find(filter)
      .populate('student', 'fullName email')
      .populate('stream', 'name')
      .populate('subject', 'name code')
      .populate('lesson', 'title')
      .select('-selectedAnswers -questions')
      .sort({ submittedAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      attempts,
    });
  } catch (error) {
    next(error);
  }
};

