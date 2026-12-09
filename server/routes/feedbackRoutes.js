const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const {
  createFeedback,
  getMyFeedback,
  getAllFeedback,
  updateFeedback,
  deleteFeedback,
} = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const {
  createFeedbackValidator,
  updateFeedbackValidator,
} = require('../validators/feedbackValidator');

// Anti-spam: max 10 submissions per hour per IP
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many submissions. Please try again later.' },
});

// Student
router.post('/', protect, authorize('student'), submitLimiter, createFeedbackValidator, validateRequest, createFeedback);
router.get('/mine', protect, authorize('student'), getMyFeedback);

// Admin
router.get('/', protect, authorize('admin'), getAllFeedback);
router.patch('/:id', protect, authorize('admin'), updateFeedbackValidator, validateRequest, updateFeedback);
router.delete('/:id', protect, authorize('admin'), deleteFeedback);

module.exports = router;