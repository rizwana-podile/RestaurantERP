const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.post('/login', authController.login);
router.get('/me', protect, authController.getMe);
router.put('/profile', protect, authController.updateProfile);
router.put('/change-password', protect, authController.changePassword);

router.post('/register', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), authController.register);
router.get('/users', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), authController.getUsers);
router.put('/users/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), authController.updateUserRoleStatus);

module.exports = router;