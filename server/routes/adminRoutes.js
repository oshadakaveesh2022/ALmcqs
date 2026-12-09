const express = require('express');
const router = express.Router();
const {
  getStudents,
  toggleStudentStatus,
  getAllQuizAttempts,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/students', getStudents);
router.patch('/students/:id/status', toggleStudentStatus);
router.get('/quiz-attempts', getAllQuizAttempts);

module.exports = router;
