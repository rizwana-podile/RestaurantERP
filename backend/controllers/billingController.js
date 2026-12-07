const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Table = require('../models/Table');
const Customer = require('../models/Customer');
const Restaurant = require('../models/Restaurant');
const Recipe = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');
const InventoryTransaction = require('../models/InventoryTransaction');
const { logAudit } = require('../utils/auditLogger');

// Deduct inventory when bill is settled
const deductStockForOrder = async (order, userId) => {
  if (order.stockDeducted) return;

  for (const item of order.items) {
    const recipe = await Recipe.findOne({ menuItemId: item.menuItemId });
    if (!recipe) continue;

    for (const ingReq of recipe.ingredients) {
      const ingredient = await Ingredient.findById(ingReq.ingredientId);
      if (!ingredient) continue;

      const totalQuantityToDeduct = ingReq.quantity * item.quantity;
      const prevStock = ingredient.currentStock;
      const newStock = Math.max(0, prevStock - totalQuantityToDeduct);

      ingredient.currentStock = Math.round(newStock * 1000) / 1000;
      await ingredient.save();

      await InventoryTransaction.create({
        ingredientId: ingredient._id,
        transactionType: 'ORDER_RECIPE_CONSUMPTION',
        quantity: -totalQuantityToDeduct,
        unit: ingReq.unit,
        previousStock: prevStock,
        newStock: ingredient.currentStock,
        referenceId: order.orderNumber,
        referenceType: 'Order',
        performedBy: userId || null,
        notes: `Settlement consumption for ${item.quantity}x ${item.name}`
      });
    }
  }

  order.stockDeducted = true;
  await order.save();
};

const ALLOWED_PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Split'];

// POST /api/billing/pay
exports.processPayment = async (req, res, next) => {
  try {
    const { orderId, paymentMethod = 'Cash', splitDetails = {}, notes = '' } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required to process payment.' });
    }
    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method. Allowed values: Cash, Card, UPI, Split.'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot process payment for a cancelled order.' });
    }

    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({ success: false, message: 'This order has already been paid.' });
    }

    const paymentCount = await Payment.countDocuments();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(paymentCount + 1).padStart(5, '0')}`;

    const payment = await Payment.create({
      invoiceNumber,
      orderId: order._id,
      cashierId: req.user ? req.user._id : null,
      customerName: order.customerName || 'Guest',
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
      grandTotal: order.grandTotal,
      paymentMethod,
      splitDetails: paymentMethod === 'Split' ? splitDetails : {},
      paymentStatus: 'Paid',
      notes
    });

    // Update order
    order.paymentStatus = 'Paid';
    order.orderStatus = 'Completed';
    await deductStockForOrder(order, req.user ? req.user._id : null);
    await order.save();

    // Free table
    if (order.tableId) {
      await Table.findByIdAndUpdate(order.tableId, {
        status: 'Available',
        currentOrderId: null
      });
    }

    // Update customer stats
    if (order.customerId) {
      await Customer.findByIdAndUpdate(order.customerId, {
        $inc: { totalVisits: 1, totalSpend: order.grandTotal },
        $set: { lastVisit: new Date() }
      });
    }

    await logAudit({
      req,
      action: 'PAYMENT_RECEIVED',
      entity: 'Payment',
      entityId: payment._id,
      details: { invoiceNumber, orderNumber: order.orderNumber, grandTotal: order.grandTotal, paymentMethod }
    });

    res.status(201).json({
      success: true,
      message: 'Payment processed and invoice generated successfully.',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/billing/payments
exports.getPayments = async (req, res, next) => {
  try {
    const { paymentMethod, paymentStatus, startDate, endDate, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (paymentMethod) filter.paymentMethod = paymentMethod;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = e;
      }
    }
    if (search) {
      filter.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;
    const total = await Payment.countDocuments(filter);
    const payments = await Payment.find(filter)
      .populate('orderId', 'orderNumber orderType items tableId')
      .populate('cashierId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: payments.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: payments
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/billing/invoice/:invoiceNumber
exports.getInvoice = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ invoiceNumber: req.params.invoiceNumber })
      .populate({
        path: 'orderId',
        populate: [
          { path: 'tableId', select: 'tableNumber section' },
          { path: 'waiterId', select: 'name' }
        ]
      })
      .populate('cashierId', 'name');

    if (!payment) return res.status(404).json({ success: false, message: 'Invoice not found.' });

    const restaurant = await Restaurant.findOne() || {
      name: 'The Grand Spice Restaurant & Lounge',
      phone: '+1 (415) 890-2345',
      address: { street: '100 Gourmet Blvd', city: 'San Francisco', state: 'CA', country: 'USA' },
      gstNumber: 'TAX-US-987654321',
      currency: '$'
    };

    res.status(200).json({
      success: true,
      data: {
        payment,
        restaurant
      }
    });
  } catch (error) {
    next(error);
  }
};