const express = require('express');
const router = express.Router();
const {
  getQuestions,
  getAvailableCount,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateRequest } = require('../middleware/errorHandler');
const { questionValidator } = require('../validators/questionValidator');

router.get('/count', protect, getAvailableCount);
router.get('/', protect, authorize('admin'), getQuestions);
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
