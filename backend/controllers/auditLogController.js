const AuditLog = require('../models/AuditLog');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/audit-logs
exports.getAuditLogs = async (req, res, next) => {
  try {
    const { action, entity, search, startDate, endDate } = req.query;
    const rawPage = Number(req.query.page);
    const rawLimit = Number(req.query.limit);
    const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 30;
    const skip = (page - 1) * limit;

    const filter = {};
    if (typeof action === 'string' && action.trim()) filter.action = action.trim();
    if (typeof entity === 'string' && entity.trim()) filter.entity = entity.trim();
    if (typeof search === 'string' && search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { userName: { $regex: safe, $options: 'i' } },
        { action: { $regex: safe, $options: 'i' } },
        { entity: { $regex: safe, $options: 'i' } }
      ];
    }
    if (startDate || endDate) {
      filter.timestamp = {};
      let startObj = null;
      let endObj = null;
      if (startDate) {
        startObj = new Date(startDate);
        if (Number.isNaN(startObj.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid startDate.' });
        }
        filter.timestamp.$gte = startObj;
      }
      if (endDate) {
        endObj = new Date(endDate);
        if (Number.isNaN(endObj.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid endDate.' });
        }
        endObj.setHours(23, 59, 59, 999);
        filter.timestamp.$lte = endObj;
      }
      if (startObj && endObj && startObj > endObj) {
        return res.status(400).json({ success: false, message: 'startDate cannot be after endDate.' });
      }
    }

    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: logs
    });
  } catch (error) {
    next(error);
  }
};
