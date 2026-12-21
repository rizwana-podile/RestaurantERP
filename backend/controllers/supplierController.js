const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const { logAudit } = require('../utils/auditLogger');

const ALLOWED_STATUSES = ['Active', 'Inactive'];
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickAllowedFields = (body = {}) => {
  const allowed = ['name', 'contactPerson', 'phone', 'email', 'address', 'categoriesSupplied', 'status'];
  const payload = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      payload[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
  }
  return payload;
};

// GET /api/suppliers
exports.getSuppliers = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid supplier status filter.' });
      }
      filter.status = status;
    }
    if (typeof search === 'string' && search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { contactPerson: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } }
      ];
    }

    const suppliers = await Supplier.find(filter).sort({ name: 1 });
    res.status(200).json({ success: true, count: suppliers.length, data: suppliers });
  } catch (error) {
    next(error);
  }
};

// POST /api/suppliers
exports.createSupplier = async (req, res, next) => {
  try {
    const payload = pickAllowedFields(req.body);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Supplier name is required.' });
    }
    if (!payload.phone) {
      return res.status(400).json({ success: false, message: 'Supplier phone number is required.' });
    }
    if (payload.status !== undefined && !ALLOWED_STATUSES.includes(payload.status)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier status.' });
    }
    if (payload.categoriesSupplied !== undefined && !Array.isArray(payload.categoriesSupplied)) {
      return res.status(400).json({ success: false, message: 'categoriesSupplied must be an array.' });
    }

    const supplier = await Supplier.create(payload);
    await logAudit({ req, action: 'SUPPLIER_CREATE', entity: 'Supplier', entityId: supplier._id, details: { name: supplier.name } });
    res.status(201).json({ success: true, message: 'Supplier created successfully.', data: supplier });
  } catch (error) {
    next(error);
  }
};

// PUT /api/suppliers/:id
exports.updateSupplier = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier ID.' });
    }
    const payload = pickAllowedFields(req.body);
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields provided for update.' });
    }
    if (payload.status !== undefined && !ALLOWED_STATUSES.includes(payload.status)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier status.' });
    }

    const supplier = await Supplier.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.status(200).json({ success: true, message: 'Supplier updated.', data: supplier });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/suppliers/:id
exports.deleteSupplier = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid supplier ID.' });
    }
    const existing = await Supplier.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }
    const openOrders = await PurchaseOrder.countDocuments({ supplierId: req.params.id, status: { $in: ['Ordered', 'Draft'] } });
    if (openOrders > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete supplier with open purchase orders.' });
    }
    await Supplier.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Supplier deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
