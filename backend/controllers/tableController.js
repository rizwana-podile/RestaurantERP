const mongoose = require('mongoose');
const Table = require('../models/Table');
const { logAudit } = require('../utils/auditLogger');

const ALLOWED_SECTIONS = ['Main Hall', 'Terrace', 'VIP Lounge', 'Bar & Lounge'];
const ALLOWED_STATUSES = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'];

// GET /api/tables
exports.getAllTables = async (req, res, next) => {
  try {
    const { section, status } = req.query;
    const filter = {};
    if (section) {
      if (!ALLOWED_SECTIONS.includes(section)) {
        return res.status(400).json({ success: false, message: 'Invalid table section filter.' });
      }
      filter.section = section;
    }
    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid table status filter.' });
      }
      filter.status = status;
    }

    const tables = await Table.find(filter)
      .populate('currentOrderId', 'orderNumber grandTotal orderStatus items createdAt')
      .sort({ tableNumber: 1 });

    res.status(200).json({ success: true, count: tables.length, data: tables });
  } catch (error) {
    next(error);
  }
};

// POST /api/tables
exports.createTable = async (req, res, next) => {
  try {
    const { tableNumber, section, capacity, notes } = req.body || {};
    if (typeof tableNumber !== 'string' || !tableNumber.trim()) {
      return res.status(400).json({ success: false, message: 'Table number is required.' });
    }
    if (section !== undefined && !ALLOWED_SECTIONS.includes(section)) {
      return res.status(400).json({ success: false, message: 'Invalid table section.' });
    }
    const parsedCapacity = capacity === undefined ? 4 : Number(capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 50) {
      return res.status(400).json({ success: false, message: 'Table capacity must be an integer between 1 and 50.' });
    }

    const normalizedNumber = tableNumber.trim();
    const existing = await Table.findOne({ tableNumber: normalizedNumber });
    if (existing) {
      return res.status(409).json({ success: false, message: `Table ${normalizedNumber} already exists.` });
    }

    const table = await Table.create({
      tableNumber: normalizedNumber,
      section: section || 'Main Hall',
      capacity: parsedCapacity,
      notes: typeof notes === 'string' ? notes.trim() : ''
    });

    await logAudit({
      req,
      action: 'TABLE_CREATE',
      entity: 'Table',
      entityId: table._id,
      details: { tableNumber: table.tableNumber, section: table.section }
    });

    res.status(201).json({ success: true, message: 'Table created successfully.', data: table });
  } catch (error) {
    next(error);
  }
};

// PUT /api/tables/:id
exports.updateTable = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID.' });
    }
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    const { tableNumber, section, capacity, status, notes } = req.body || {};
    if (tableNumber !== undefined) {
      if (typeof tableNumber !== 'string' || !tableNumber.trim()) {
        return res.status(400).json({ success: false, message: 'Table number cannot be empty.' });
      }
      const trimmed = tableNumber.trim();
      if (trimmed !== table.tableNumber) {
        const duplicate = await Table.findOne({ tableNumber: trimmed });
        if (duplicate) {
          return res.status(409).json({ success: false, message: `Table ${trimmed} already exists.` });
        }
      }
      table.tableNumber = trimmed;
    }
    if (section !== undefined) {
      if (!ALLOWED_SECTIONS.includes(section)) {
        return res.status(400).json({ success: false, message: 'Invalid table section.' });
      }
      table.section = section;
    }
    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);
      if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 50) {
        return res.status(400).json({ success: false, message: 'Table capacity must be an integer between 1 and 50.' });
      }
      table.capacity = parsedCapacity;
    }
    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid table status.' });
      }
      table.status = status;
      if (status === 'Available') table.currentOrderId = null;
    }
    if (notes !== undefined) {
      table.notes = typeof notes === 'string' ? notes.trim() : '';
    }

    await table.save();

    await logAudit({
      req,
      action: 'TABLE_UPDATE',
      entity: 'Table',
      entityId: table._id,
      details: { tableNumber: table.tableNumber, status: table.status }
    });

    res.status(200).json({ success: true, message: 'Table updated successfully.', data: table });
  } catch (error) {
    next(error);
  }
};

// PUT /api/tables/:id/status
exports.updateTableStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID.' });
    }
    const { status } = req.body || {};
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid table status.' });
    }
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    table.status = status;
    if (status === 'Available') {
      table.currentOrderId = null;
    }
    await table.save();

    await logAudit({
      req,
      action: 'TABLE_STATUS_CHANGE',
      entity: 'Table',
      entityId: table._id,
      details: { tableNumber: table.tableNumber, newStatus: status }
    });

    res.status(200).json({ success: true, message: 'Table status updated.', data: table });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tables/:id
exports.deleteTable = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid table ID.' });
    }
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    if (table.status === 'Occupied') {
      return res.status(400).json({ success: false, message: 'Cannot delete an occupied table with an active order.' });
    }

    await Table.findByIdAndDelete(req.params.id);

    await logAudit({
      req,
      action: 'TABLE_DELETE',
      entity: 'Table',
      entityId: req.params.id,
      details: { tableNumber: table.tableNumber }
    });

    res.status(200).json({ success: true, message: 'Table deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
