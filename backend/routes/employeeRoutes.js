const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'HR/Staff Manager'), employeeController.getEmployees);
router.post('/', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'HR/Staff Manager'), employeeController.createEmployee);
router.put('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'HR/Staff Manager'), employeeController.updateEmployee);
router.delete('/:id', protect, authorizeRoles('Super Admin', 'Restaurant Manager', 'HR/Staff Manager'), employeeController.deleteEmployee);

module.exports = router;