const { body } = require('express-validator');

const questionValidator = [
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
    .notEmpty()
    .withMessage('Lesson is required')
    .isMongoId()
    .withMessage('Invalid lesson ID'),
  body('questionText')
    .trim()
    .notEmpty()
    .withMessage('Question text is required'),
  body('options')
    .custom((value) => {
      let parsed = value;
      if (typeof value === 'string') {
        try {
          parsed = JSON.parse(value);
        } catch {
          throw new Error('Options must be a valid array of 4 choices');
        }
      }
      if (
        !Array.isArray(parsed) ||
        parsed.length !== 4 ||
        parsed.some((opt) => typeof opt !== 'string' || !opt.trim())
      ) {
        throw new Error('Exactly four non-empty answer options are required');
      }
      return true;
    }),
  body('correctAnswer')
    .notEmpty()
    .withMessage('Correct answer index is required')
    .isInt({ min: 0, max: 3 })
    .withMessage('Correct answer must be between 0 and 3'),
  body('explanation')
    .trim()
    .notEmpty()
    .withMessage('Detailed explanation is required'),
  body('difficulty')
    .optional()
    .isIn(['Easy', 'Medium', 'Hard'])
    .withMessage('Difficulty must be Easy, Medium, or Hard'),
  body('status')
    .optional()
    .isIn(['published', 'draft'])
    .withMessage('Status must be published or draft'),
];

const bulkQuestionValidator = [
  body('stream').isMongoId().withMessage('Invalid stream ID'),
  body('subject').isMongoId().withMessage('Invalid subject ID'),
  body('lesson').isMongoId().withMessage('Invalid lesson ID'),
  body('questions')
    .isArray({ min: 1, max: 500 })
    .withMessage('Upload between 1 and 500 questions at a time'),
];

module.exports = { questionValidator, bulkQuestionValidator };
