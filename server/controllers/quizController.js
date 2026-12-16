const mongoose = require("mongoose");
const Question = require("../models/Question");
const QuizAttempt = require("../models/QuizAttempt");
const getIncorrectQuestionIds = require("../utils/getIncorrectQuestionIds");

// @desc    Start a new MCQ practice quiz
// @route   POST /api/quiz/start
// @access  Private (Student/Admin)
exports.startQuiz = async (req, res, next) => {
  try {
    const {
      stream,
      subject,
      lesson,
      questionCount,
      timeLimitMinutes,
      wrongAnswersOnly,
    } = req.body;

    const matchFilter = {
      stream: new mongoose.Types.ObjectId(stream),
      subject: new mongoose.Types.ObjectId(subject),
      status: "published",
    };

    if (lesson) {
      matchFilter.lesson = new mongoose.Types.ObjectId(lesson);
    }

    if (lesson && req.body.subTopic)
      matchFilter.subTopic = String(req.body.subTopic);

    if (wrongAnswersOnly) {
      const incorrectQuestionIds = await getIncorrectQuestionIds(req.user._id);
      if (incorrectQuestionIds.length === 0) {
        return res.status(404).json({
          success: false,
          message: "You do not have any incorrectly answered questions to practice yet.",
        });
      }
      matchFilter._id = { $in: incorrectQuestionIds };
    }

    const availableCount = await Question.countDocuments(matchFilter);
    if (availableCount === 0) {
      return res.status(404).json({
        success: false,
        message: wrongAnswersOnly
          ? "No incorrectly answered questions are available for this selection."
          : "No published MCQ questions found for the selected criteria.",
      });
    }

    const sampleSize = Math.min(Number(questionCount), availableCount);

    const sampledQuestions = await Question.aggregate([
      { $match: matchFilter },
      { $sample: { size: sampleSize } },
      {
        $project: {
          questionText: 1,
          image: 1,
          options: 1,
          difficulty: 1,
          lesson: 1,
        },
      },
    ]);

    const questionIds = sampledQuestions.map((q) => q._id);
    const timeLimitSeconds = timeLimitMinutes
      ? Number(timeLimitMinutes) * 60
      : null;

    const attempt = await QuizAttempt.create({
      student: req.user._id,
      stream,
      subject,
      lesson: lesson || null,
      questions: questionIds,
      totalQuestions: questionIds.length,
      timeLimitSeconds,
      startedAt: new Date(),
      status: "in_progress",
    });

    const populatedAttempt = await QuizAttempt.findById(attempt._id)
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title");

    return res.status(201).json({
      success: true,
      attempt: {
        _id: populatedAttempt._id,
        stream: populatedAttempt.stream,
        subject: populatedAttempt.subject,
        lesson: populatedAttempt.lesson,
        totalQuestions: populatedAttempt.totalQuestions,
        timeLimitSeconds: populatedAttempt.timeLimitSeconds,
        startedAt: populatedAttempt.startedAt,
      },
      questions: sampledQuestions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the student's active quiz with saved progress
// @route   GET /api/quiz/resume
// @access  Private
exports.getInProgressQuiz = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findOne({
      student: req.user._id,
      status: "in_progress",
    })
      .sort({ createdAt: -1 })
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title");

    if (!attempt) {
      return res.status(200).json({ success: true, attempt: null });
    }

    const questionDocs = await Question.find({
      _id: { $in: attempt.questions },
    }).select("questionText image options difficulty lesson");
    const questionMap = new Map(
      questionDocs.map((question) => [String(question._id), question]),
    );
    const questions = attempt.questions
      .map((questionId) => questionMap.get(String(questionId)))
      .filter(Boolean);

    const answers = attempt.selectedAnswers.reduce((result, answer) => {
      if (answer.selectedOption !== null && answer.selectedOption !== undefined) {
        result[String(answer.question)] = answer.selectedOption;
      }
      return result;
    }, {});

    const remainingTimeSeconds = attempt.timeLimitSeconds
      ? Math.max(
          0,
          attempt.timeLimitSeconds -
            Math.ceil((Date.now() - new Date(attempt.startedAt).getTime()) / 1000),
        )
      : null;

    return res.status(200).json({
      success: true,
      attempt: {
        _id: attempt._id,
        stream: attempt.stream,
        subject: attempt.subject,
        lesson: attempt.lesson,
        totalQuestions: attempt.totalQuestions,
        timeLimitSeconds: attempt.timeLimitSeconds,
        startedAt: attempt.startedAt,
        currentQuestionIndex: Math.min(
          attempt.currentQuestionIndex,
          Math.max(questions.length - 1, 0),
        ),
        remainingTimeSeconds,
      },
      questions,
      answers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save a student's in-progress quiz answers and question position
// @route   PUT /api/quiz/progress/:id
// @access  Private
exports.saveQuizProgress = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.id);
    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Quiz attempt not found.",
      });
    }

    if (String(attempt.student) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this quiz attempt.",
      });
    }

    if (attempt.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "This quiz is no longer in progress.",
      });
    }

    const { answers, currentQuestionIndex } = req.body;
    const questionIds = new Set(attempt.questions.map(String));
    const savedAnswers = new Map();

    for (const answer of answers) {
      if (!questionIds.has(String(answer.questionId))) {
        return res.status(400).json({
          success: false,
          message: "An answer does not belong to this quiz.",
        });
      }

      const selectedOption =
        answer.selectedOption === null ? null : Number(answer.selectedOption);
      if (
        selectedOption !== null &&
        (!Number.isInteger(selectedOption) || selectedOption < 0 || selectedOption > 3)
      ) {
        return res.status(400).json({
          success: false,
          message: "Selected option must be between 0 and 3.",
        });
      }

      if (selectedOption === null) {
        savedAnswers.delete(String(answer.questionId));
      } else {
        savedAnswers.set(String(answer.questionId), selectedOption);
      }
    }

    if (currentQuestionIndex >= attempt.totalQuestions) {
      return res.status(400).json({
        success: false,
        message: "Current question index is outside this quiz.",
      });
    }

    attempt.selectedAnswers = attempt.questions
      .filter((questionId) => savedAnswers.has(String(questionId)))
      .map((questionId) => ({
        question: questionId,
        selectedOption: savedAnswers.get(String(questionId)),
      }));
    attempt.currentQuestionIndex = currentQuestionIndex;
    await attempt.save();

    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit a quiz attempt and calculate score on backend
// @route   POST /api/quiz/submit
// @access  Private
exports.submitQuiz = async (req, res, next) => {
  try {
    const { attemptId, answers } = req.body;

    const attempt = await QuizAttempt.findById(attemptId);
    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Quiz attempt not found.",
      });
    }

    if (String(attempt.student) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to submit this quiz attempt.",
      });
    }

    if (attempt.status === "submitted") {
      return res.status(400).json({
        success: false,
        message:
          "This quiz has already been submitted. Duplicate submissions are not allowed.",
      });
    }

    const questionDocs = await Question.find({
      _id: { $in: attempt.questions },
    });

    const questionMap = new Map();
    questionDocs.forEach((q) => questionMap.set(String(q._id), q));

    const answerMap = new Map();
    if (Array.isArray(answers)) {
      answers.forEach((a) => {
        if (a && a.questionId) {
          answerMap.set(
            String(a.questionId),
            a.selectedOption !== null && a.selectedOption !== undefined
              ? Number(a.selectedOption)
              : null,
          );
        }
      });
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const evaluatedAnswers = attempt.questions.map((qId) => {
      const qDoc = questionMap.get(String(qId));
      const selected = answerMap.has(String(qId))
        ? answerMap.get(String(qId))
        : null;

      if (
        selected === null ||
        selected < 0 ||
        selected > 3 ||
        Number.isNaN(selected)
      ) {
        unansweredCount += 1;
        return {
          question: qId,
          selectedOption: null,
          isCorrect: false,
        };
      }

      const isCorrect = qDoc ? selected === qDoc.correctAnswer : false;
      if (isCorrect) {
        correctCount += 1;
      } else {
        incorrectCount += 1;
      }

      return {
        question: qId,
        selectedOption: selected,
        isCorrect,
      };
    });

    const totalQuestions = attempt.totalQuestions;
    const score = correctCount;
    const percentage =
      totalQuestions > 0
        ? Math.round((correctCount / totalQuestions) * 1000) / 10
        : 0;

    const submittedAt = new Date();
    const timeTaken = Math.max(
      1,
      Math.round(
        (submittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000,
      ),
    );

    attempt.selectedAnswers = evaluatedAnswers;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.score = score;
    attempt.percentage = percentage;
    attempt.submittedAt = submittedAt;
    attempt.timeTaken = timeTaken;
    attempt.status = "submitted";

    await attempt.save();

    return res.status(200).json({
      success: true,
      message: "Quiz submitted successfully.",
      resultId: attempt._id,
      summary: {
        totalQuestions,
        correctCount,
        incorrectCount,
        unansweredCount,
        score,
        percentage,
        timeTaken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's quiz practice history
// @route   GET /api/quiz/history
// @access  Private
exports.getQuizHistory = async (req, res, next) => {
  try {
    const filter = {
      student: req.user._id,
      status: "submitted",
    };

    if (req.query.subject) filter.subject = req.query.subject;

    const attempts = await QuizAttempt.find(filter)
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title")
      .select("-selectedAnswers -questions")
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      attempts,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed quiz result with explanations (only after submission)
// @route   GET /api/quiz/results/:id
// @access  Private
exports.getQuizResult = async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.id)
      .populate("student", "fullName email")
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title")
      .populate({
        path: "questions",
        select:
          "questionText image options correctAnswer explanation difficulty lesson",
        populate: { path: "lesson", select: "title" },
      });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Quiz result not found.",
      });
    }

    const isOwner = String(attempt.student._id) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this quiz result.",
      });
    }

    if (attempt.status !== "submitted") {
      return res.status(400).json({
        success: false,
        message:
          "Explanations and results are only available after quiz submission.",
      });
    }

    const answerLookup = new Map();
    attempt.selectedAnswers.forEach((ans) => {
      answerLookup.set(String(ans.question), ans);
    });

    const reviewItems = attempt.questions.map((q) => {
      const ans = answerLookup.get(String(q._id));
      return {
        _id: q._id,
        questionText: q.questionText,
        image: q.image,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        lesson: q.lesson,
        selectedOption: ans ? ans.selectedOption : null,
        isCorrect: ans ? ans.isCorrect : false,
      };
    });

    const answeredCount = attempt.correctCount + attempt.incorrectCount;
    const accuracy =
      answeredCount > 0
        ? Math.round((attempt.correctCount / answeredCount) * 1000) / 10
        : 0;

    return res.status(200).json({
      success: true,
      result: {
        _id: attempt._id,
        student: attempt.student,
        stream: attempt.stream,
        subject: attempt.subject,
        lesson: attempt.lesson,
        totalQuestions: attempt.totalQuestions,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        unansweredCount: attempt.unansweredCount,
        score: attempt.score,
        percentage: attempt.percentage,
        accuracy,
        timeTaken: attempt.timeTaken,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        reviewItems,
      },
    });
  } catch (error) {
    next(error);
  }
};
