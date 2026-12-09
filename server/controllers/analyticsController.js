const QuizAttempt = require('../models/QuizAttempt');
const Subject = require('../models/Subject');
const Stream = require('../models/Stream');
const Lesson = require('../models/Lesson');
const Question = require('../models/Question');
const User = require('../models/User');

// @desc    Get student analytics
// @route   GET /api/analytics/student
// @access  Private (Student/Admin)
exports.getStudentAnalytics = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const attempts = await QuizAttempt.find({
      student: studentId,
      status: 'submitted',
    })
      .populate('subject', 'name code')
      .populate('stream', 'name')
      .populate('lesson', 'title')
      .sort({ submittedAt: 1 })
      .lean();

    const totalQuizzes = attempts.length;
    let totalQuestionsAttempted = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalUnanswered = 0;
    let sumPercentage = 0;

    const subjectStatsMap = new Map();

    attempts.forEach((att) => {
      totalQuestionsAttempted += att.totalQuestions;
      totalCorrect += att.correctCount;
      totalIncorrect += att.incorrectCount;
      totalUnanswered += att.unansweredCount;
      sumPercentage += att.percentage;

      if (att.subject) {
        const subId = String(att.subject._id);
        if (!subjectStatsMap.has(subId)) {
          subjectStatsMap.set(subId, {
            subjectId: subId,
            subjectName: att.subject.name,
            subjectCode: att.subject.code || '',
            quizzes: 0,
            totalQuestions: 0,
            correct: 0,
            incorrect: 0,
            unanswered: 0,
          });
        }
        const entry = subjectStatsMap.get(subId);
        entry.quizzes += 1;
        entry.totalQuestions += att.totalQuestions;
        entry.correct += att.correctCount;
        entry.incorrect += att.incorrectCount;
        entry.unanswered += att.unansweredCount;
      }
    });

    const totalAnswered = totalCorrect + totalIncorrect;
    const overallAccuracy =
      totalAnswered > 0
        ? Math.round((totalCorrect / totalAnswered) * 1000) / 10
        : 0;
    const averageScore =
      totalQuizzes > 0
        ? Math.round((sumPercentage / totalQuizzes) * 10) / 10
        : 0;

    const subjectPerformance = Array.from(subjectStatsMap.values()).map((s) => {
      const answered = s.correct + s.incorrect;
      const accuracy =
        answered > 0 ? Math.round((s.correct / answered) * 1000) / 10 : 0;
      const scorePercentage =
        s.totalQuestions > 0
          ? Math.round((s.correct / s.totalQuestions) * 1000) / 10
          : 0;
      return {
        ...s,
        accuracy,
        scorePercentage,
      };
    });

    const sortedByAccuracy = [...subjectPerformance].sort(
      (a, b) => b.accuracy - a.accuracy
    );
    const bestSubjects = sortedByAccuracy.filter((s) => s.accuracy >= 60).slice(0, 3);
    const weakSubjects = [...subjectPerformance]
      .filter((s) => s.accuracy < 65)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 3);

    // Recommended subjects: weak subjects + unpracticed subjects in student's stream
    let recommendedSubjects = [];
    if (req.user.stream) {
      const streamSubjects = await Subject.find({
        stream: req.user.stream._id || req.user.stream,
        isActive: true,
      })
        .select('name code')
        .lean();

      const practicedIds = new Set(subjectPerformance.map((s) => s.subjectId));
      const unpracticed = streamSubjects
        .filter((s) => !practicedIds.has(String(s._id)))
        .map((s) => ({
          subjectId: String(s._id),
          subjectName: s.name,
          subjectCode: s.code || '',
          reason: 'Not practiced yet',
          accuracy: null,
        }));

      const weakRecs = weakSubjects.map((s) => ({
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        subjectCode: s.subjectCode,
        reason: `Low accuracy (${s.accuracy}%)`,
        accuracy: s.accuracy,
      }));

      recommendedSubjects = [...weakRecs, ...unpracticed].slice(0, 4);
    }

    const progressOverTime = attempts.slice(-15).map((att, index) => ({
      label: `#${index + 1}`,
      date: new Date(att.submittedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      percentage: att.percentage,
      subject: att.subject?.name || 'Quiz',
    }));

    const recentHistory = [...attempts].reverse().slice(0, 5);

    return res.status(200).json({
      success: true,
      analytics: {
        totalQuizzes,
        totalQuestionsAttempted,
        totalCorrect,
        totalIncorrect,
        totalUnanswered,
        overallAccuracy,
        averageScore,
        subjectPerformance,
        bestSubjects,
        weakSubjects,
        recommendedSubjects,
        progressOverTime,
        recentHistory,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get admin platform analytics
// @route   GET /api/analytics/admin
// @access  Admin
exports.getAdminAnalytics = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalStudents,
      activeStudents,
      totalQuestions,
      publishedQuestions,
      draftQuestions,
      totalSubjects,
      totalStreams,
      totalLessons,
      totalQuizzesAttempted,
      recentAttempts,
      recentStudents,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({
        role: 'student',
        isActive: true,
        lastLoginAt: { $gte: thirtyDaysAgo },
      }),
      Question.countDocuments(),
      Question.countDocuments({ status: 'published' }),
      Question.countDocuments({ status: 'draft' }),
      Subject.countDocuments(),
      Stream.countDocuments(),
      Lesson.countDocuments(),
      QuizAttempt.countDocuments({ status: 'submitted' }),
      QuizAttempt.find({ status: 'submitted' })
        .populate('student', 'fullName email')
        .populate('subject', 'name')
        .sort({ submittedAt: -1 })
        .limit(8)
        .lean(),
      User.find({ role: 'student' })
        .populate('stream', 'name')
        .select('fullName email stream createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const questionsByStream = await Question.aggregate([
      {
        $group: {
          _id: '$stream',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'streams',
          localField: '_id',
          foreignField: '_id',
          as: 'streamDoc',
        },
      },
      { $unwind: '$streamDoc' },
      {
        $project: {
          name: '$streamDoc.name',
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]);

    const subjectPerformance = await QuizAttempt.aggregate([
      { $match: { status: 'submitted' } },
      {
        $group: {
          _id: '$subject',
          attempts: { $sum: 1 },
          avgPercentage: { $avg: '$percentage' },
        },
      },
      {
        $lookup: {
          from: 'subjects',
          localField: '_id',
          foreignField: '_id',
          as: 'subjectDoc',
        },
      },
      { $unwind: '$subjectDoc' },
      {
        $project: {
          name: '$subjectDoc.name',
          attempts: 1,
          avgPercentage: { $round: ['$avgPercentage', 1] },
        },
      },
      { $sort: { attempts: -1 } },
      { $limit: 8 },
    ]);

    return res.status(200).json({
      success: true,
      analytics: {
        totalStudents,
        activeStudents,
        totalQuestions,
        publishedQuestions,
        draftQuestions,
        totalSubjects,
        totalStreams,
        totalLessons,
        totalQuizzesAttempted,
        questionsByStream,
        subjectPerformance,
        recentAttempts,
        recentStudents,
      },
    });
  } catch (error) {
    next(error);
  }
};
