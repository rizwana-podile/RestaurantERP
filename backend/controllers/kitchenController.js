const Order = require('../models/Order');
const { logAudit } = require('../utils/auditLogger');

// GET /api/kitchen/orders
exports.getKitchenOrders = async (req, res, next) => {
  try {
    // Show active kitchen tickets: Pending, Confirmed, Preparing, Ready
    const orders = await Order.find({
      orderStatus: { $in: ['Pending', 'Confirmed', 'Preparing', 'Ready'] }
    })
      .populate('tableId', 'tableNumber section')
      .populate('waiterId', 'name')
      .sort({ createdAt: 1 }); // FIFO queue

    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

// PUT /api/kitchen/orders/:id/status
exports.updateKitchenStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'Preparing', 'Ready'
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    order.orderStatus = status;
    order.items.forEach(item => {
      item.status = status;
    });

    await order.save();

    await logAudit({
      req,
      action: 'KITCHEN_STATUS_UPDATE',
      entity: 'Order',
      entityId: order._id,
      details: { orderNumber: order.orderNumber, status }
    });

    res.status(200).json({
      success: true,
      message: `Order ${order.orderNumber} is now ${status}.`,
      data: order
    });
  } catch (error) {
    next(error);
  }
};