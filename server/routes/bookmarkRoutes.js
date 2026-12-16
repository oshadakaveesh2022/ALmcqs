const express = require('express');
const {
  getBookmarks,
  getBookmarkIds,
  addBookmark,
  removeBookmark,
} = require('../controllers/bookmarkController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/errorHandler');
const { param } = require('express-validator');

const router = express.Router();

router.use(protect);
router.get('/', getBookmarks);
router.get('/ids', getBookmarkIds);
router.post('/:questionId', param('questionId').isMongoId(), validateRequest, addBookmark);
router.delete('/:questionId', param('questionId').isMongoId(), validateRequest, removeBookmark);

module.exports = router;
