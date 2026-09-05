import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge, EmptyState } from '../components/common/CommonComponents';
import { Calendar, Plus, RefreshCw, CheckCircle, XCircle, Users } from 'lucide-react';

export const ReservationsPage = () => {
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New reservation form
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    guestCount: 2,
    tableId: '',
    reservationDate: new Date().toISOString().split('T')[0],
    timeSlot: '19:00',
    specialRequests: ''
  });

  const { showToast } = useNotifications();

  const fetchReservations = async () => {
    try {
      setLoading(true);
      const [resRes, tableRes] = await Promise.all([
        api.get('/reservations'),
        api.get('/tables')
      ]);
      if (resRes.data.success) setReservations(resRes.data.data);
      if (tableRes.data.success) setTables(tableRes.data.data);
    } catch (err) {
      showToast('Failed to load reservations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const handleCreateReservation = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/reservations', form);
      if (res.data.success) {
        showToast('Reservation booked successfully!', 'success');
        setIsModalOpen(false);
        setForm({
          customerName: '',
          customerPhone: '',
          customerEmail: '',
          guestCount: 2,
          tableId: '',
          reservationDate: new Date().toISOString().split('T')[0],
          timeSlot: '19:00',
          specialRequests: ''
        });
        fetchReservations();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to book reservation', 'error');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await api.put(`/reservations/${id}`, { status });
      if (res.data.success) {
        showToast(`Reservation marked as ${status}`, 'success');
        fetchReservations();
      }
    } catch (err) {
      showToast('Failed to update reservation', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Table Bookings & Reservations</h1>
          <p className="text-xs text-slate-500">Prevent double-bookings, schedule guest visits, and manage arrival seating</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchReservations}
            className="px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Booking #</th>
                <th className="py-3 px-4">Guest Details</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Table</th>
                <th className="py-3 px-4">Party Size</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">Loading bookings...</td>
                </tr>
              ) : reservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <EmptyState title="No table reservations found" />
                  </td>
                </tr>
              ) : (
                reservations.map((res) => (
                  <tr key={res._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{res.reservationNumber}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{res.customerName}</span>
                      <span className="block text-[10px] text-slate-400">{res.customerPhone}</span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {res.reservationDate} at {res.timeSlot}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      Table {res.tableId?.tableNumber || 'N/A'} ({res.tableId?.section})
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {res.guestCount} Guests
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={
                        res.status === 'Confirmed' ? 'info' :
                        res.status === 'Seated' ? 'warning' :
                        res.status === 'Completed' ? 'success' : 'danger'
                      }>
                        {res.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        {res.status === 'Confirmed' && (
                          <button
                            onClick={() => handleUpdateStatus(res._id, 'Seated')}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-[10px] shadow-2xs"
                          >
                            Seat Guests
                          </button>
                        )}
                        {res.status === 'Seated' && (
                          <button
                            onClick={() => handleUpdateStatus(res._id, 'Completed')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] shadow-2xs"
                          >
                            Complete
                          </button>
                        )}
                        {['Confirmed', 'Pending'].includes(res.status) && (
                          <button
                            onClick={() => handleUpdateStatus(res._id, 'Cancelled')}
                            className="px-2 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-[10px] font-semibold"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Booking Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Table Reservation"
      >
        <form onSubmit={handleCreateReservation} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Guest Full Name</label>
            <input
              type="text"
              required
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. John Doe"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                required
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                placeholder="+1 555-0123"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Number of Guests</label>
              <input
                type="number"
                min="1"
                required
                value={form.guestCount}
                onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reservation Date</label>
              <input
                type="date"
                required
                value={form.reservationDate}
                onChange={(e) => setForm({ ...form, reservationDate: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Time Slot</label>
              <input
                type="time"
                required
                value={form.timeSlot}
                onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Assign Dining Table</label>
            <select
              required
              value={form.tableId}
              onChange={(e) => setForm({ ...form, tableId: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="">-- Select Available Table --</option>
              {tables.map((t) => (
                <option key={t._id} value={t._id}>
                  Table {t.tableNumber} ({t.section} - {t.capacity} seats)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Special Requests</label>
            <textarea
              rows="2"
              value={form.specialRequests}
              onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. Window table, birthday cake presentation"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs transition-colors"
          >
            Confirm Reservation
          </button>
        </form>
      </Modal>
    </div>
  );
};