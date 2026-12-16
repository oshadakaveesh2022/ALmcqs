const express = require('express');
const router = express.Router();
const {
  startQuiz,
  getInProgressQuiz,
  saveQuizProgress,
  submitQuiz,
  getQuizHistory,
  getQuizResult,
} = require('../controllers/quizController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const {
  startQuizValidator,
  submitQuizValidator,
  saveQuizProgressValidator,
} = require('../validators/quizValidator');

router.post('/start', protect, startQuizValidator, validateRequest, startQuiz);
router.get('/resume', protect, getInProgressQuiz);
router.put(
  '/progress/:id',
  protect,
  saveQuizProgressValidator,
  validateRequest,
  saveQuizProgress,
);
router.post('/submit', protect, submitQuizValidator, validateRequest, submitQuiz);
router.get('/history', protect, getQuizHistory);
router.get('/results/:id', protect, getQuizResult);

module.exports = router;
