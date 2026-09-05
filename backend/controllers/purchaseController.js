const PurchaseOrder = require('../models/PurchaseOrder');
const Ingredient = require('../models/Ingredient');
const InventoryTransaction = require('../models/InventoryTransaction');
const Notification = require('../models/Notification');
const { logAudit } = require('../utils/auditLogger');

// GET /api/purchases
exports.getPurchaseOrders = async (req, res, next) => {
  try {
    const { status, supplierId, search, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (supplierId) filter.supplierId = supplierId;
    if (search) {
      filter.poNumber = { $regex: search, $options: 'i' };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await PurchaseOrder.countDocuments(filter);
    const pos = await PurchaseOrder.find(filter)
      .populate('supplierId', 'name contactPerson phone')
      .populate('items.ingredientId', 'name sku unit')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: pos.length,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      data: pos
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/purchases
exports.createPurchaseOrder = async (req, res, next) => {
  try {
    const { supplierId, items, tax = 0, expectedDeliveryDate, notes } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Purchase order must have at least one item.' });
    }

    const subtotal = items.reduce((acc, i) => acc + (Number(i.quantity) * Number(i.unitPrice)), 0);
    const grandTotal = subtotal + Number(tax);

    const count = await PurchaseOrder.countDocuments();
    const poNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const po = await PurchaseOrder.create({
      poNumber,
      supplierId,
      items: items.map(i => ({
        ingredientId: i.ingredientId,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        total: Number(i.quantity) * Number(i.unitPrice)
      })),
      subtotal: Math.round(subtotal * 100) / 100,
      tax: Number(tax),
      grandTotal: Math.round(grandTotal * 100) / 100,
      expectedDeliveryDate,
      status: 'Ordered',
      notes,
      createdBy: req.user ? req.user._id : null
    });

    await logAudit({
      req,
      action: 'PURCHASE_ORDER_CREATE',
      entity: 'PurchaseOrder',
      entityId: po._id,
      details: { poNumber, supplierId, grandTotal }
    });

    res.status(201).json({ success: true, message: 'Purchase order created.', data: po });
  } catch (error) {
    next(error);
  }
};

// PUT /api/purchases/:id/receive (Crucial Workflow 2: Goods Receipt)
exports.receivePurchaseOrder = async (req, res, next) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id).populate('items.ingredientId');
    if (!po) return res.status(404).json({ success: false, message: 'Purchase order not found.' });

    if (po.status === 'Received') {
      return res.status(400).json({ success: false, message: 'This purchase order has already been received.' });
    }

    // Auto-increase ingredient inventory stock
    for (const item of po.items) {
      const ingredient = await Ingredient.findById(item.ingredientId._id || item.ingredientId);
      if (!ingredient) continue;

      const prevStock = ingredient.currentStock;
      const newStock = prevStock + Number(item.quantity);

      ingredient.currentStock = Math.round(newStock * 1000) / 1000;
      // Update unit cost if purchase price provided
      if (item.unitPrice > 0) {
        ingredient.unitCost = item.unitPrice;
      }
      await ingredient.save();

      await InventoryTransaction.create({
        ingredientId: ingredient._id,
        transactionType: 'PURCHASE_RECEIPT',
        quantity: Number(item.quantity),
        unit: ingredient.unit,
        previousStock: prevStock,
        newStock: ingredient.currentStock,
        referenceId: po.poNumber,
        referenceType: 'PurchaseOrder',
        performedBy: req.user ? req.user._id : null,
        notes: `Received from PO ${po.poNumber}`
      });
    }

    po.status = 'Received';
    po.actualDeliveryDate = new Date();
    await po.save();

    await Notification.create({
      title: 'Purchase Order Received',
      message: `Purchase order ${po.poNumber} received. Stock has been incremented automatically.`,
      type: 'PURCHASE_RECEIVED',
      link: '/inventory'
    });

    await logAudit({
      req,
      action: 'PURCHASE_ORDER_RECEIVE',
      entity: 'PurchaseOrder',
      entityId: po._id,
      details: { poNumber: po.poNumber, itemsCount: po.items.length }
    });

    res.status(200).json({
      success: true,
      message: `Purchase order ${po.poNumber} received and stock updated successfully.`,
      data: po
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/purchases/:id/status
exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ success: false, message: 'Purchase order not found.' });

    po.status = status;
    await po.save();
    res.status(200).json({ success: true, message: 'Status updated.', data: po });
  } catch (error) {
    next(error);
  }
};