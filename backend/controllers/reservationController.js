const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const Notification = require('../models/Notification');
const { logAudit } = require('../utils/auditLogger');

// GET /api/reservations
exports.getReservations = async (req, res, next) => {
  try {
    const { date, status, search } = req.query;
    const filter = {};
    if (date) filter.reservationDate = date;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
        { reservationNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const reservations = await Reservation.find(filter)
      .populate('tableId', 'tableNumber section capacity')
      .sort({ reservationDate: -1, timeSlot: 1 });

    res.status(200).json({ success: true, count: reservations.length, data: reservations });
  } catch (error) {
    next(error);
  }
};

const ALLOWED_RESERVATION_STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled', 'No-show'];

// POST /api/reservations
exports.createReservation = async (req, res, next) => {
  try {
    const { customerName, customerPhone, customerEmail, guestCount, tableId, reservationDate, timeSlot, specialRequests } = req.body;

    if (!customerName || !String(customerName).trim() || !customerPhone || !String(customerPhone).trim() || !tableId || !reservationDate || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, phone, tableId, reservationDate, and timeSlot are required.'
      });
    }

    const guests = guestCount === undefined ? 2 : Number(guestCount);
    if (!Number.isInteger(guests) || guests < 1) {
      return res.status(400).json({ success: false, message: 'Guest count must be a positive integer.' });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Selected table not found.' });
    }
    if (table.capacity && guests > table.capacity) {
      return res.status(400).json({
        success: false,
        message: `Guest count (${guests}) exceeds table ${table.tableNumber} capacity (${table.capacity}).`
      });
    }

    // Check table conflict for same date and timeSlot
    const conflict = await Reservation.findOne({
      tableId,
      reservationDate,
      timeSlot,
      status: { $in: ['Pending', 'Confirmed', 'Seated'] }
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'This table is already reserved for the selected date and time slot. Please choose another table or time.'
      });
    }

    const count = await Reservation.countDocuments();
    const reservationNumber = `RES-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const reservation = await Reservation.create({
      reservationNumber,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail,
      guestCount: guests,
      tableId,
      reservationDate,
      timeSlot,
      specialRequests,
      status: 'Confirmed'
    });

    // Update table status to Reserved if date is today
    const todayStr = new Date().toISOString().split('T')[0];
    if (reservationDate === todayStr) {
      await Table.findByIdAndUpdate(tableId, { status: 'Reserved' });
    }

    await Notification.create({
      title: 'New Reservation Confirmed',
      message: `Reservation ${reservationNumber} for ${customerName} (${guestCount} guests) at ${timeSlot}.`,
      type: 'NEW_RESERVATION',
      link: '/reservations'
    });

    await logAudit({
      req,
      action: 'RESERVATION_CREATE',
      entity: 'Reservation',
      entityId: reservation._id,
      details: { reservationNumber, customerName, reservationDate, timeSlot }
    });

    res.status(201).json({ success: true, message: 'Reservation created successfully.', data: reservation });
  } catch (error) {
    next(error);
  }
};

// PUT /api/reservations/:id
exports.updateReservation = async (req, res, next) => {
  try {
    if (req.body.status !== undefined && !ALLOWED_RESERVATION_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: 'Invalid reservation status.' });
    }
    if (req.body.guestCount !== undefined) {
      const guests = Number(req.body.guestCount);
      if (!Number.isInteger(guests) || guests < 1) {
        return res.status(400).json({ success: false, message: 'Guest count must be a positive integer.' });
      }
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });

    const prevStatus = reservation.status;
    const newStatus = req.body.status || prevStatus;

    const allowedFields = [
      'customerName',
      'customerPhone',
      'customerEmail',
      'guestCount',
      'tableId',
      'reservationDate',
      'timeSlot',
      'specialRequests',
      'status'
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        reservation[field] = req.body[field];
      }
    }
    await reservation.save();

    // Table state coordination
    if (newStatus === 'Seated') {
      await Table.findByIdAndUpdate(reservation.tableId, { status: 'Occupied' });
    } else if (['Completed', 'Cancelled', 'No-show'].includes(newStatus)) {
      const table = await Table.findById(reservation.tableId);
      if (table && table.status === 'Reserved') {
        table.status = 'Available';
        await table.save();
      }
    }

    await logAudit({
      req,
      action: 'RESERVATION_UPDATE',
      entity: 'Reservation',
      entityId: reservation._id,
      details: { status: newStatus }
    });

    res.status(200).json({ success: true, message: 'Reservation updated.', data: reservation });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/reservations/:id
exports.deleteReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findByIdAndDelete(req.params.id);
    if (!reservation) return res.status(404).json({ success: false, message: 'Reservation not found.' });

    res.status(200).json({ success: true, message: 'Reservation deleted successfully.' });
  } catch (error) {
    next(error);
  }
};