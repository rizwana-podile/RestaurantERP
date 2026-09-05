import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, EmptyState } from '../components/common/CommonComponents';
import { Truck, Plus, Phone, Mail, MapPin, Edit2, Trash2 } from 'lucide-react';

export const SuppliersPage = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editSupplier, setEditSupplier] = useState(null);

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    categoriesSupplied: ''
  });

  const { formatPrice } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/suppliers');
      if (res.data.success) {
        setSuppliers(res.data.data);
      }
    } catch (err) {
      showToast('Failed to load suppliers', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleOpenModal = (sup = null) => {
    if (sup) {
      setEditSupplier(sup);
      setForm({
        name: sup.name,
        contactPerson: sup.contactPerson || '',
        phone: sup.phone,
        email: sup.email || '',
        address: sup.address || '',
        categoriesSupplied: sup.categoriesSupplied?.join(', ') || ''
      });
    } else {
      setEditSupplier(null);
      setForm({
        name: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        categoriesSupplied: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      categoriesSupplied: form.categoriesSupplied.split(',').map((s) => s.trim()).filter(Boolean)
    };

    try {
      if (editSupplier) {
        await api.put(`/suppliers/${editSupplier._id}`, payload);
        showToast('Supplier updated successfully!', 'success');
      } else {
        await api.post('/suppliers', payload);
        showToast('Supplier created successfully!', 'success');
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error saving supplier', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Truck className="w-5 h-5 text-amber-500" />
            <span>Supplier & Vendor Directory</span>
          </h1>
          <p className="text-xs text-slate-500">Manage raw material vendors, contracts, and contact profiles</p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          className="self-start sm:self-auto px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplier</span>
        </button>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 py-12 text-center text-slate-400">Loading vendors...</div>
        ) : suppliers.length === 0 ? (
          <div className="col-span-3">
            <EmptyState title="No suppliers registered" />
          </div>
        ) : (
          suppliers.map((sup) => (
            <div key={sup._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <div className="flex items-start justify-between pb-3 border-b border-slate-100 mb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{sup.name}</h3>
                    <span className="text-[11px] text-slate-500 font-medium">Rep: {sup.contactPerson || 'N/A'}</span>
                  </div>
                  <button
                    onClick={() => handleOpenModal(sup)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{sup.phone}</span>
                  </div>
                  {sup.email && (
                    <div className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{sup.email}</span>
                    </div>
                  )}
                  {sup.address && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{sup.address}</span>
                    </div>
                  )}
                </div>

                {sup.categoriesSupplied?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {sup.categoriesSupplied.map((cat, idx) => (
                      <span key={idx} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-semibold">
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Outstanding:</span>
                <span className={`font-bold ${sup.outstandingBalance > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                  {formatPrice(sup.outstandingBalance)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editSupplier ? 'Edit Supplier' : 'Register New Vendor'}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Company / Vendor Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. Pacific Coast Dairy"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
            <input
              type="text"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="e.g. John Miller"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Categories Supplied (Comma separated)</label>
            <input
              type="text"
              value={form.categoriesSupplied}
              onChange={(e) => setForm({ ...form, categoriesSupplied: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              placeholder="Dairy, Meat, Vegetables"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            {editSupplier ? 'Save Updates' : 'Add Supplier'}
          </button>
        </form>
      </Modal>
    </div>
  );
};