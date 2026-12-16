const Question = require("../models/Question");
const Stream = require("../models/Stream");
const Subject = require("../models/Subject");
const Lesson = require("../models/Lesson");
const getIncorrectQuestionIds = require("../utils/getIncorrectQuestionIds");

// @desc    Get questions with search/filter (Admin only)
// @route   GET /api/questions
// @access  Admin
exports.getQuestions = async (req, res, next) => {
  try {
    const {
      stream,
      subject,
      lesson,
      difficulty,
      status,
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (stream) filter.stream = stream;
    if (subject) filter.subject = subject;
    if (lesson) filter.lesson = lesson;
    if (difficulty) filter.difficulty = difficulty;
    if (status) filter.status = status;
    if (search) {
      filter.questionText = { $regex: search, $options: "i" };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate("stream", "name")
        .populate("subject", "name code")
        .populate("lesson", "title")
        .populate("createdBy", "fullName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Question.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      questions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get available published question count for quiz setup
// @route   GET /api/questions/count
// @access  Private (Student/Admin)
exports.getAvailableCount = async (req, res, next) => {
  try {
    const { stream, subject, lesson } = req.query;
    const filter = { status: "published" };
    if (stream) filter.stream = stream;
    if (subject) filter.subject = subject;
    if (lesson) filter.lesson = lesson;
    if (req.query.subTopic) filter.subTopic = req.query.subTopic;
    if (req.query.wrongAnswersOnly === "true") {
      const incorrectQuestionIds = await getIncorrectQuestionIds(req.user._id);
      filter._id = { $in: incorrectQuestionIds };
    }

    const count = await Question.countDocuments(filter);
    return res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create an MCQ question
// @route   POST /api/questions
// @access  Admin
exports.createQuestion = async (req, res, next) => {
  try {
    const {
      stream,
      subject,
      lesson,
      questionText,
      options,
      correctAnswer,
      explanation,
      difficulty,
      status,
      imageUrl,
    } = req.body;

    const [streamDoc, subjectDoc, lessonDoc] = await Promise.all([
      Stream.findById(stream),
      Subject.findById(subject),
      Lesson.findById(lesson),
    ]);

    if (!streamDoc || !subjectDoc || !lessonDoc) {
      return res.status(404).json({
        success: false,
        message: "Stream, Subject, or Lesson not found.",
      });
    }

    const parsedOptions =
      typeof options === "string" ? JSON.parse(options) : options;

    let image = imageUrl || "";
    if (req.file) {
      image = `/uploads/${req.file.filename}`;
    }

    const question = await Question.create({
      stream,
      subject,
      lesson,
      questionText,
      image,
      options: parsedOptions.map((o) => o.trim()),
      correctAnswer: Number(correctAnswer),
      explanation,
      difficulty: difficulty || "Medium",
      status: status || "published",
      createdBy: req.user._id,
      subTopic: lessonDoc.subTopics.includes(req.body.subTopic)
        ? req.body.subTopic
        : "",
    });

    const populated = await Question.findById(question._id)
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title");

    return res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a validated batch of MCQ questions
// @route   POST /api/questions/bulk
// @access  Admin
exports.bulkCreateQuestions = async (req, res, next) => {
  try {
    const { stream, subject, lesson, questions } = req.body;
    const [streamDoc, subjectDoc, lessonDoc] = await Promise.all([
      Stream.findById(stream),
      Subject.findById(subject),
      Lesson.findById(lesson),
    ]);

    if (
      !streamDoc ||
      !subjectDoc ||
      !lessonDoc ||
      String(subjectDoc.stream) !== String(streamDoc._id) ||
      String(lessonDoc.stream) !== String(streamDoc._id) ||
      String(lessonDoc.subject) !== String(subjectDoc._id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Selected stream, subject, and lesson do not match.",
      });
    }

    const preparedQuestions = [];
    const errors = [];

    for (const [index, row] of questions.entries()) {
      const rowNumber = index + 2;
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        errors.push({ row: rowNumber, message: "Question row must be an object." });
        continue;
      }

      const subTopic = String(row.subTopic || "").trim();
      if (subTopic && !lessonDoc.subTopics.includes(subTopic)) {
        errors.push({
          row: rowNumber,
          message: `Unknown sub-topic "${subTopic}" for the selected lesson.`,
        });
        continue;
      }

      const question = new Question({
        stream: streamDoc._id,
        subject: subjectDoc._id,
        lesson: lessonDoc._id,
        subTopic,
        questionText: row.questionText,
        options: row.options,
        correctAnswer: Number(row.correctAnswer),
        explanation: row.explanation,
        difficulty: row.difficulty || "Medium",
        status: row.status || "draft",
        createdBy: req.user._id,
      });

      try {
        await question.validate();
        preparedQuestions.push(question);
      } catch (error) {
        errors.push({
          row: rowNumber,
          message: Object.values(error.errors)
            .map((validationError) => validationError.message)
            .join(" "),
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "No questions were imported. Fix the rows below and try again.",
        errors,
      });
    }

    const importedQuestions = await Question.insertMany(preparedQuestions);
    return res.status(201).json({
      success: true,
      message: `${importedQuestions.length} questions imported successfully.`,
      insertedCount: importedQuestions.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an MCQ question
// @route   PUT /api/questions/:id
// @access  Admin
exports.updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    const {
      stream,
      subject,
      lesson,
      questionText,
      options,
      correctAnswer,
      explanation,
      difficulty,
      status,
      imageUrl,
      removeImage,
    } = req.body;

    if (stream !== undefined) question.stream = stream;
    if (subject !== undefined) question.subject = subject;
    if (lesson !== undefined) question.lesson = lesson;
    if (questionText !== undefined) question.questionText = questionText;
    if (options !== undefined) {
      const parsedOptions =
        typeof options === "string" ? JSON.parse(options) : options;
      question.options = parsedOptions.map((o) => o.trim());
    }
    if (correctAnswer !== undefined)
      question.correctAnswer = Number(correctAnswer);
    if (explanation !== undefined) question.explanation = explanation;
    if (difficulty !== undefined) question.difficulty = difficulty;
    if (status !== undefined) question.status = status;

    if (req.file) {
      question.image = `/uploads/${req.file.filename}`;
    } else if (removeImage === "true" || removeImage === true) {
      question.image = "";
    } else if (imageUrl !== undefined) {
      question.image = imageUrl;
    }

    if (req.body.subTopic !== undefined) question.subTopic = req.body.subTopic;
    const parent = await Lesson.findById(question.lesson);
    if (!parent?.subTopics.includes(question.subTopic)) question.subTopic = "";

    await question.save();

    const populated = await Question.findById(question._id)
      .populate("stream", "name")
      .populate("subject", "name code")
      .populate("lesson", "title");

    return res.status(200).json({
      success: true,
      message: "Question updated successfully.",
      question: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an MCQ question
// @route   DELETE /api/questions/:id
// @access  Admin
exports.deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    await question.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
