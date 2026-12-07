const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');
const { validateLogin, validateRegister } = require('../middleware/validateRequest');

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: Number(process.env.RATE_LIMIT_MAX || 40) });

router.post('/login', authLimiter, validateLogin, authController.login);
router.get('/me', protect, authController.getMe);
router.put('/profile', protect, authController.updateProfile);
router.put('/change-password', protect, authController.changePassword);

router.post('/register', authLimiter, protect, authorizeRoles('Super Admin', 'Restaurant Manager'), validateRegister, authController.register);
router.get('/users', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), authController.getUsers);
router.put('/users/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager'), authController.updateUserRoleStatus);

module.exports = router;