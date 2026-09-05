import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Settings, Save, CheckCircle } from 'lucide-react';

export const SettingsPage = () => {
  const { restaurant, refreshRestaurant } = useRestaurant();
  const { showToast } = useNotifications();
  const [form, setForm] = useState({ ...restaurant });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (restaurant) setForm({ ...restaurant });
  }, [restaurant]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/restaurant', form);
      if (res.data.success) {
        showToast('Restaurant configuration saved successfully!', 'success');
        refreshRestaurant();
      }
    } catch (err) {
      showToast('Failed to update restaurant settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <Settings className="w-5 h-5 text-amber-500" />
          <span>Restaurant Settings & Invoicing Details</span>
        </h1>
        <p className="text-xs text-slate-500">Configure business identity, tax rates, operating hours, and receipt headers</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Restaurant Legal Name</label>
            <input
              type="text"
              required
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Brand Logo Icon</label>
            <input
              type="text"
              value={form.logo || '🍽️'}
              onChange={(e) => setForm({ ...form, logo: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tax / GST Number</label>
            <input
              type="text"
              value={form.gstNumber || ''}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Currency Symbol</label>
            <input
              type="text"
              value={form.currency || '$'}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Standard Tax Percentage (%)</label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={form.taxPercentage || 5}
              onChange={(e) => setForm({ ...form, taxPercentage: Number(e.target.value) })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Daily Opening Time</label>
            <input
              type="text"
              value={form.openingTime || '10:00 AM'}
              onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Daily Closing Time</label>
            <input
              type="text"
              value={form.closingTime || '11:00 PM'}
              onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Printed Receipt Footer Note</label>
          <textarea
            rows="2"
            value={form.receiptFooterNote || ''}
            onChange={(e) => setForm({ ...form, receiptFooterNote: e.target.value })}
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            placeholder="Thank you for dining with us! Please visit again."
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="py-3 px-6 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs flex items-center space-x-2 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
        </button>
      </form>
    </div>
  );
};