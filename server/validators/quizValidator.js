const { body } = require('express-validator');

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

module.exports = { startQuizValidator, submitQuizValidator };
