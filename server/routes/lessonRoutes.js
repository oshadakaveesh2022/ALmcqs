const express = require('express');
const router = express.Router();
const {
  getLessons,
  createLesson,
  updateLesson,
  deleteLesson,
} = require('../controllers/lessonController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { lessonValidator } = require('../validators/curriculumValidator');

router.get('/', getLessons);
router.post('/', protect, authorize('admin'), lessonValidator, validateRequest, createLesson);
router.put('/:id', protect, authorize('admin'), lessonValidator, validateRequest, updateLesson);
router.delete('/:id', protect, authorize('admin'), deleteLesson);

module.exports = router;
