const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = [
  'Super Admin',
  'Restaurant Manager',
  'Cashier',
  'Waiter',
  'Chef',
  'Inventory Manager',
  'Accountant',
  'HR/Staff Manager'
];

const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};
  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }
  if (!password || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Password is required.' });
  }
  return next();
};

const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
  }
  if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }
  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({ success: false, message: `Invalid role. Allowed roles: ${ALLOWED_ROLES.join(', ')}` });
  }
  return next();
};

module.exports = { validateLogin, validateRegister, ALLOWED_ROLES };
