const express = require('express');
const router = express.Router();
const {
  getQuestions,
  getAvailableCount,
  createQuestion,
  bulkCreateQuestions,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateRequest } = require('../middleware/errorHandler');
const {
  questionValidator,
  bulkQuestionValidator,
} = require('../validators/questionValidator');

router.get('/count', protect, getAvailableCount);
router.get('/', protect, authorize('admin'), getQuestions);
router.post(
  '/bulk',
  protect,
  authorize('admin'),
  bulkQuestionValidator,
  validateRequest,
  bulkCreateQuestions,
);
router.post(
  '/',
  protect,
  authorize('admin'),
  upload.single('image'),
  questionValidator,
  validateRequest,
  createQuestion
);
router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.single('image'),
  questionValidator,
  validateRequest,
  updateQuestion
);
router.delete('/:id', protect, authorize('admin'), deleteQuestion);

module.exports = router;
