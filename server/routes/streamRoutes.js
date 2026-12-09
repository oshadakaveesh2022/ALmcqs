const express = require('express');
const router = express.Router();
const {
  getStreams,
  createStream,
  updateStream,
  deleteStream,
} = require('../controllers/streamController');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { streamValidator } = require('../validators/curriculumValidator');

router.get('/', getStreams);
router.post('/', protect, authorize('admin'), streamValidator, validateRequest, createStream);
router.put('/:id', protect, authorize('admin'), streamValidator, validateRequest, updateStream);
router.delete('/:id', protect, authorize('admin'), deleteStream);

module.exports = router;
