const { body } = require('express-validator');

const createFeedbackValidator = [
  body('type').isIn(['feedback', 'complaint']).withMessage('Type must be feedback or complaint'),
  body('category')
    .optional({ checkFalsy: true })
    .isIn(['question_error', 'app_bug', 'content_request', 'account', 'other'])
    .withMessage('Invalid category'),
  body('subject')
    .trim()
    .notEmpty().withMessage('Subject is required')
    .isLength({ max: 120 }).withMessage('Subject must be 120 characters or less'),
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 10, max: 2000 }).withMessage('Message must be 10 to 2000 characters'),
  body('rating')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
];

const updateFeedbackValidator = [
  body('status')
    .optional()
    .isIn(['open', 'in_review', 'resolved']).withMessage('Invalid status'),
  body('adminReply')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Reply must be 2000 characters or less'),
];

module.exports = { createFeedbackValidator, updateFeedbackValidator };