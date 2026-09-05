import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge, EmptyState } from '../components/common/CommonComponents';
import { Boxes, Plus, Search, AlertTriangle, ArrowUpDown, History } from 'lucide-react';

export const InventoryPage = () => {
  const [ingredients, setIngredients] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);

  // Forms
  const [addForm, setAddForm] = useState({
    name: '',
    sku: '',
    category: 'Vegetables',
    unit: 'kg',
    currentStock: 10,
    minStockLevel: 5,
    maxStockLevel: 50,
    unitCost: 2.5,
    supplierId: ''
  });

  const [adjustForm, setAdjustForm] = useState({
    adjustmentType: 'STOCK_IN',
    quantity: 5,
    notes: ''
  });

  const { formatPrice } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);
      if (lowStockOnly) params.append('lowStock', 'true');

      const [invRes, supRes] = await Promise.all([
        api.get(`/inventory?${params.toString()}`),
        api.get('/suppliers')
      ]);

      if (invRes.data.success) setIngredients(invRes.data.data);
      if (supRes.data.success) setSuppliers(supRes.data.data);
    } catch (err) {
      showToast('Failed to load inventory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [categoryFilter, lowStockOnly]);

  const handleCreateIngredient = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/inventory', addForm);
      if (res.data.success) {
        showToast(`Ingredient ${addForm.name} created!`, 'success');
        setIsAddModalOpen(false);
        setAddForm({
          name: '',
          sku: '',
          category: 'Vegetables',
          unit: 'kg',
          currentStock: 10,
          minStockLevel: 5,
          maxStockLevel: 50,
          unitCost: 2.5,
          supplierId: ''
        });
        fetchInventory();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error creating ingredient', 'error');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!selectedIngredient) return;
    try {
      const res = await api.post(`/inventory/${selectedIngredient._id}/adjust`, adjustForm);
      if (res.data.success) {
        showToast('Stock adjusted successfully!', 'success');
        setIsAdjustModalOpen(false);
        setAdjustForm({ adjustmentType: 'STOCK_IN', quantity: 5, notes: '' });
        fetchInventory();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Stock adjustment failed', 'error');
    }
  };

  const categories = ['Dairy', 'Meat & Poultry', 'Vegetables', 'Grains & Flour', 'Spices & Seasoning', 'Oils & Sauces', 'Beverages & Syrups', 'Packaging'];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Boxes className="w-5 h-5 text-amber-500" />
            <span>Raw Ingredient Inventory</span>
          </h1>
          <p className="text-xs text-slate-500">Live stock tracking, automatic consumption audit logs, and safety thresholds</p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="self-start sm:self-auto px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Ingredient</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search ingredient or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchInventory()}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto overflow-x-auto custom-scrollbar">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <label className="flex items-center space-x-1.5 text-xs font-semibold text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
            />
            <span>Low Stock Alerts Only</span>
          </label>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Ingredient / SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Safety Threshold</th>
                <th className="py-3 px-4">Unit Cost</th>
                <th className="py-3 px-4">Total Value</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">Loading stock...</td>
                </tr>
              ) : ingredients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center">
                    <EmptyState title="No inventory items found" />
                  </td>
                </tr>
              ) : (
                ingredients.map((ing) => {
                  const isLow = ing.currentStock <= ing.minStockLevel;
                  return (
                    <tr key={ing._id} className={`hover:bg-slate-50/70 ${isLow ? 'bg-rose-50/20' : ''}`}>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900">{ing.name}</span>
                        <span className="block text-[10px] text-slate-400 font-mono">{ing.sku}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{ing.category}</td>
                      <td className="py-3 px-4">
                        <span className={`font-bold ${isLow ? 'text-rose-600 text-sm' : 'text-slate-900'}`}>
                          {ing.currentStock} {ing.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-medium">
                        Min: {ing.minStockLevel} {ing.unit}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{formatPrice(ing.unitCost)}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {formatPrice(ing.currentStock * ing.unitCost)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={isLow ? 'danger' : 'success'}>
                          {isLow ? 'Low Stock' : 'Adequate'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedIngredient(ing);
                            setIsAdjustModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 text-[10px] font-bold inline-flex items-center space-x-1"
                        >
                          <ArrowUpDown className="w-3 h-3" />
                          <span>Adjust Stock</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={`Adjust Stock: ${selectedIngredient?.name}`}
      >
        <form onSubmit={handleAdjustStock} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Adjustment Action</label>
            <select
              value={adjustForm.adjustmentType}
              onChange={(e) => setAdjustForm({ ...adjustForm, adjustmentType: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="STOCK_IN">Stock In (+) Restock / Delivery</option>
              <option value="STOCK_OUT">Stock Out (-) Manual Usage</option>
              <option value="WASTAGE_SPOILAGE">Wastage / Spoilage (-)</option>
              <option value="ADJUSTMENT">Audit Count Correction</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Quantity ({selectedIngredient?.unit})
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={adjustForm.quantity}
              onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason / Notes</label>
            <input
              type="text"
              required
              placeholder="e.g. Broken packaging, physical stock count adjustment"
              value={adjustForm.notes}
              onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            Confirm Adjustment
          </button>
        </form>
      </Modal>

      {/* Add Ingredient Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Inventory Ingredient"
      >
        <form onSubmit={handleCreateIngredient} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ingredient Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Saffron Strands Grade A"
              value={addForm.name}
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SKU</label>
              <input
                type="text"
                required
                placeholder="ING-SAF-01"
                value={addForm.sku}
                onChange={(e) => setAddForm({ ...addForm, sku: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl uppercase font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={addForm.category}
                onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unit</label>
              <select
                value={addForm.unit}
                onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="l">l</option>
                <option value="ml">ml</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Initial Stock</label>
              <input
                type="number"
                min="0"
                value={addForm.currentStock}
                onChange={(e) => setAddForm({ ...addForm, currentStock: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Min Alert Level</label>
              <input
                type="number"
                min="1"
                value={addForm.minStockLevel}
                onChange={(e) => setAddForm({ ...addForm, minStockLevel: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Unit Cost ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={addForm.unitCost}
                onChange={(e) => setAddForm({ ...addForm, unitCost: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Preferred Supplier</label>
              <select
                value={addForm.supplierId}
                onChange={(e) => setAddForm({ ...addForm, supplierId: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              >
                <option value="">-- Select Vendor --</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            Add Ingredient
          </button>
        </form>
      </Modal>
    </div>
  );
};