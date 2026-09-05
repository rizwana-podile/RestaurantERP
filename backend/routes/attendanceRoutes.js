const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, attendanceController.getAttendance);
router.post('/check-in', protect, attendanceController.checkIn);
router.post('/check-out', protect, attendanceController.checkOut);
router.post('/mark', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'HR/Staff Manager'), attendanceController.markAttendance);

module.exports = router;