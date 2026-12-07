const AuditLog = require('../models/AuditLog');

const logAudit = async ({ req, action, entity, entityId = '', details = {} }) => {
  try {
    const userId = req && req.user ? req.user._id : null;
    const userName = req && req.user ? req.user.name : 'System';
    const userRole = req && req.user ? req.user.role : 'System';
    const forwardedFor = req && req.headers ? req.headers['x-forwarded-for'] : '';
    const remoteAddr = req && req.socket ? req.socket.remoteAddress : '';
    const ipAddress = forwardedFor || remoteAddr || '';

    await AuditLog.create({
      userId,
      userName,
      userRole,
      action,
      entity,
      entityId: String(entityId),
      details,
      ipAddress,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
};

module.exports = { logAudit };