const Table = require('../models/Table');
const Order = require('../models/Order');
const { logAudit } = require('../utils/auditLogger');

// GET /api/tables
exports.getAllTables = async (req, res, next) => {
  try {
    const { section, status } = req.query;
    const filter = {};
    if (section) filter.section = section;
    if (status) filter.status = status;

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
    const { tableNumber, section, capacity, notes } = req.body;
    const existing = await Table.findOne({ tableNumber: tableNumber.trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: `Table ${tableNumber} already exists.` });
    }

    const table = await Table.create({
      tableNumber: tableNumber.trim(),
      section,
      capacity: Number(capacity) || 4,
      notes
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
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    Object.assign(table, req.body);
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
    const { status } = req.body;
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