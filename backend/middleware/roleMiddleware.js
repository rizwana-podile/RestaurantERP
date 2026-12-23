const normalizeRole = (role) => (typeof role === 'string' ? role.trim().toLowerCase() : '');

const hasAuthorizedRole = (userRole, allowedRoles = []) => {
  const normalized = normalizeRole(userRole);
  if (!normalized) return false;
  if (normalized === 'super admin') return true;
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) return false;
  return allowedRoles.map(normalizeRole).includes(normalized);
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req || !req.user) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required.'
      });
    }

    if (!hasAuthorizedRole(req.user.role, allowedRoles)) {
      return res.status(403).json({
        success: false,
        message: `Permission Denied. Role '${req.user.role}' is not authorized to access this resource.`,
        requiredRoles: allowedRoles
      });
    }

    return next();
  };
};

module.exports = { authorizeRoles, hasAuthorizedRole, normalizeRole };
