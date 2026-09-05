const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const { logAudit } = require('../utils/auditLogger');

// GET /api/suppliers
exports.getSuppliers = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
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
    const supplier = await Supplier.create(req.body);
    await logAudit({ req, action: 'SUPPLIER_CREATE', entity: 'Supplier', entityId: supplier._id, details: { name: supplier.name } });
    res.status(201).json({ success: true, message: 'Supplier created successfully.', data: supplier });
  } catch (error) {
    next(error);
  }
};

// PUT /api/suppliers/:id
exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    res.status(200).json({ success: true, message: 'Supplier updated.', data: supplier });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/suppliers/:id
exports.deleteSupplier = async (req, res, next) => {
  try {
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