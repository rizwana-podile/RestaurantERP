const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required.'
      });
    }

    // Super Admin has universal access
    if (req.user.role === 'Super Admin') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Permission Denied. Role '${req.user.role}' is not authorized to access this resource.`,
        requiredRoles: allowedRoles
      });
    }

    next();
  };
};

module.exports = { authorizeRoles };