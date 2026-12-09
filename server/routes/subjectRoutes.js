const express = require('express');
const router = express.Router();
const {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
} = require('../controllers/subjectController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { subjectValidator } = require('../validators/curriculumValidator');

router.get('/', getSubjects);
router.post('/', protect, authorize('admin'), subjectValidator, validateRequest, createSubject);
router.put('/:id', protect, authorize('admin'), subjectValidator, validateRequest, updateSubject);
router.delete('/:id', protect, authorize('admin'), deleteSubject);

module.exports = router;
