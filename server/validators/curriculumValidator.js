const { body } = require('express-validator');

const streamValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Stream name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Stream name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
];

const subjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Subject name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Subject name must be between 2 and 120 characters'),
  body('stream')
    .notEmpty()
    .withMessage('A/L Stream is required')
    .isMongoId()
    .withMessage('Invalid stream ID'),
  body('code')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Subject code cannot exceed 20 characters'),
];

const lessonValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Lesson title is required')
    .isLength({ min: 2, max: 160 })
    .withMessage('Lesson title must be between 2 and 160 characters'),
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
];

module.exports = { streamValidator, subjectValidator, lessonValidator };
