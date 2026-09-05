import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge } from '../components/common/CommonComponents';
import { Grid, Plus, Users, RefreshCw, CheckCircle, Utensils } from 'lucide-react';

export const TablesPage = () => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTable, setNewTable] = useState({ tableNumber: '', section: 'Main Hall', capacity: 4, notes: '' });

  const { hasRole } = useAuth();
  const { showToast } = useNotifications();

  const fetchTables = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tables');
      if (res.data.success) {
        setTables(res.data.data);
      }
    } catch (err) {
      showToast('Failed to load table floor plan', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleStatusChange = async (tableId, status) => {
    try {
      const res = await api.put(`/tables/${tableId}/status`, { status });
      if (res.data.success) {
        showToast(`Table status updated to ${status}`, 'success');
        fetchTables();
      }
    } catch (err) {
      showToast('Failed to update table status', 'error');
    }
  };

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/tables', newTable);
      if (res.data.success) {
        showToast(`Table ${newTable.tableNumber} added!`, 'success');
        setIsModalOpen(false);
        setNewTable({ tableNumber: '', section: 'Main Hall', capacity: 4, notes: '' });
        fetchTables();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error creating table', 'error');
    }
  };

  const sections = ['ALL', 'Main Hall', 'Terrace', 'VIP Lounge', 'Bar & Lounge'];
  const filteredTables = selectedSection === 'ALL'
    ? tables
    : tables.filter((t) => t.section === selectedSection);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Available':
        return 'border-emerald-300 bg-emerald-50/40 text-emerald-950 ring-1 ring-emerald-500/20';
      case 'Occupied':
        return 'border-rose-300 bg-rose-50/40 text-rose-950 ring-1 ring-rose-500/20';
      case 'Reserved':
        return 'border-amber-300 bg-amber-50/40 text-amber-950 ring-1 ring-amber-500/20';
      case 'Cleaning':
        return 'border-blue-300 bg-blue-50/40 text-blue-950 ring-1 ring-blue-500/20';
      default:
        return 'border-slate-300 bg-slate-50 text-slate-700';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Interactive Floor Plan</h1>
          <p className="text-xs text-slate-500">Live dining table occupancy, seating, and section allocations</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchTables}
            className="px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          {hasRole('Super Admin', 'Restaurant Manager') && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Table</span>
            </button>
          )}
        </div>
      </div>

      {/* Sections Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 custom-scrollbar">
        {sections.map((sec) => (
          <button
            key={sec}
            onClick={() => setSelectedSection(sec)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              selectedSection === sec
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {sec === 'ALL' ? 'All Dining Sections' : sec}
          </button>
        ))}
      </div>

      {/* Table Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {filteredTables.map((table) => (
          <div
            key={table._id}
            className={`rounded-2xl border p-4 flex flex-col justify-between shadow-xs transition-all hover:shadow-md ${getStatusColor(
              table.status
            )}`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-base font-black text-slate-900">{table.tableNumber}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/80 border">
                  {table.status}
                </span>
              </div>
              <div className="flex items-center space-x-1.5 text-xs text-slate-600">
                <Users className="w-3.5 h-3.5" />
                <span>{table.capacity} Guests</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">{table.section}</span>
            </div>

            {/* Active Order Details if Occupied */}
            {table.currentOrderId && (
              <div className="mt-3 pt-2 border-t border-slate-200/60 text-[11px]">
                <span className="text-slate-500">Order:</span>{' '}
                <strong className="text-slate-800">{table.currentOrderId.orderNumber}</strong>
                <span className="block text-slate-600 font-semibold">
                  Total: ${table.currentOrderId.grandTotal}
                </span>
              </div>
            )}

            {/* Status Change Selector */}
            <div className="mt-4 pt-2 border-t border-slate-200/60">
              <select
                value={table.status}
                onChange={(e) => handleStatusChange(table._id, e.target.value)}
                className="w-full text-[11px] font-semibold bg-white/90 border border-slate-300 rounded-lg p-1 text-slate-800 focus:outline-none"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Reserved">Reserved</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      {/* Add Table Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Restaurant Table"
      >
        <form onSubmit={handleCreateTable} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Table Number</label>
            <input
              type="text"
              required
              placeholder="e.g. T-10, VIP-03"
              value={newTable.tableNumber}
              onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Section</label>
            <select
              value={newTable.section}
              onChange={(e) => setNewTable({ ...newTable, section: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="Main Hall">Main Hall</option>
              <option value="Terrace">Terrace</option>
              <option value="VIP Lounge">VIP Lounge</option>
              <option value="Bar & Lounge">Bar & Lounge</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Seating Capacity</label>
            <input
              type="number"
              min="1"
              max="20"
              required
              value={newTable.capacity}
              onChange={(e) => setNewTable({ ...newTable, capacity: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            Create Table
          </button>
        </form>
      </Modal>
    </div>
  );
};