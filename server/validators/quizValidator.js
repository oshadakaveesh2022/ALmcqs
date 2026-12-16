const { body, param } = require('express-validator');

const startQuizValidator = [
  body('stream')
    .notEmpty()
    .withMessage('A/L Stream is required')
    .isMongoId()
    .withMessage('Invalid stream ID'),
  body('subject')
    .notEmpty()
    .withMessage('Subject is required')
    .isMongoId()
    .withMessage('Invalid subject ID'),
  body('lesson')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid lesson ID'),
  body('questionCount')
    .notEmpty()
    .withMessage('Number of questions is required')
    .isInt({ min: 1, max: 100 })
    .withMessage('Question count must be between 1 and 100'),
  body('timeLimitMinutes')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1, max: 180 })
    .withMessage('Time limit must be between 1 and 180 minutes'),
  body('wrongAnswersOnly')
    .optional()
    .isBoolean()
    .withMessage('Wrong answers only must be true or false'),
];

const submitQuizValidator = [
  body('attemptId')
    .notEmpty()
    .withMessage('Quiz attempt ID is required')
    .isMongoId()
    .withMessage('Invalid attempt ID'),
  body('answers')
    .isArray()
    .withMessage('Answers must be an array'),
];

const saveQuizProgressValidator = [
  param('id').isMongoId().withMessage('Invalid attempt ID'),
  body('currentQuestionIndex')
    .isInt({ min: 0 })
    .withMessage('Current question index must be a non-negative integer'),
  body('answers')
    .isArray()
    .withMessage('Answers must be an array'),
  body('answers.*.questionId')
    .isMongoId()
    .withMessage('Invalid question ID'),
  body('answers.*.selectedOption')
    .exists()
    .withMessage('Selected option is required')
    .bail()
    .optional({ nullable: true })
    .isInt({ min: 0, max: 3 })
    .withMessage('Selected option must be between 0 and 3'),
];

module.exports = {
  startQuizValidator,
  submitQuizValidator,
  saveQuizProgressValidator,
};
