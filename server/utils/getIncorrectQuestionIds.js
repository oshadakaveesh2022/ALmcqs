const mongoose = require('mongoose');
const QuizAttempt = require('../models/QuizAttempt');

const getIncorrectQuestionIds = async (studentId) => {
  const incorrectQuestions = await QuizAttempt.aggregate([
    {
      $match: {
        student: new mongoose.Types.ObjectId(String(studentId)),
        status: 'submitted',
      },
    },
    { $unwind: '$selectedAnswers' },
    {
      $match: {
        'selectedAnswers.isCorrect': false,
        'selectedAnswers.selectedOption': { $ne: null },
      },
    },
    { $group: { _id: '$selectedAnswers.question' } },
  ]);

  return incorrectQuestions.map(({ _id }) => _id);
};

module.exports = getIncorrectQuestionIds;
