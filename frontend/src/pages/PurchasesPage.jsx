import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge, EmptyState } from '../components/common/CommonComponents';
import { ShoppingBag, Plus, CheckCircle, Trash2, Calendar, RefreshCw } from 'lucide-react';

export const PurchasesPage = () => {
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // PO Form
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [poItems, setPoItems] = useState([]);
  const [tax, setTax] = useState(0);
  const [notes, setNotes] = useState('');

  const { formatPrice } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const [poRes, supRes, ingRes] = await Promise.all([
        api.get('/purchases'),
        api.get('/suppliers'),
        api.get('/inventory')
      ]);
      if (poRes.data.success) setPurchaseOrders(poRes.data.data);
      if (supRes.data.success) setSuppliers(supRes.data.data);
      if (ingRes.data.success) setIngredients(ingRes.data.data);
    } catch (err) {
      showToast('Failed to load purchase orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, []);

  const handleOpenCreate = () => {
    setSelectedSupplierId(suppliers[0]?._id || '');
    setPoItems([
      {
        ingredientId: ingredients[0]?._id || '',
        quantity: 10,
        unitPrice: ingredients[0]?.unitCost || 2.5
      }
    ]);
    setTax(0);
    setNotes('');
    setIsModalOpen(true);
  };

  const handleAddItemRow = () => {
    if (ingredients.length === 0) return;
    setPoItems((prev) => [
      ...prev,
      {
        ingredientId: ingredients[0]._id,
        quantity: 10,
        unitPrice: ingredients[0].unitCost
      }
    ]);
  };

  const handleUpdateItemRow = (idx, field, value) => {
    setPoItems((prev) => {
      const updated = [...prev];
      updated[idx][field] = value;
      if (field === 'ingredientId') {
        const found = ingredients.find((i) => i._id === value);
        if (found) updated[idx].unitPrice = found.unitCost;
      }
      return updated;
    });
  };

  const handleRemoveRow = (idx) => {
    setPoItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    if (poItems.length === 0) {
      showToast('Add at least one item to the purchase order', 'warning');
      return;
    }
    try {
      const res = await api.post('/purchases', {
        supplierId: selectedSupplierId,
        items: poItems,
        tax: Number(tax) || 0,
        notes
      });
      if (res.data.success) {
        showToast(`Purchase order ${res.data.data.poNumber} created!`, 'success');
        setIsModalOpen(false);
        fetchPurchases();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error creating purchase order', 'error');
    }
  };

  // Crucial Workflow 2 Action: Mark Goods Received -> Auto increments inventory!
  const handleReceivePO = async (poId) => {
    if (!window.confirm('Mark this purchase order as Received? Stock will automatically increase in inventory!')) return;
    try {
      const res = await api.put(`/purchases/${poId}/receive`);
      if (res.data.success) {
        showToast(res.data.message, 'success');
        fetchPurchases();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to receive goods', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            <span>Procurement & Purchase Orders</span>
          </h1>
          <p className="text-xs text-slate-500">Restock raw ingredients from suppliers. Receiving goods auto-increments inventory!</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchPurchases}
            className="px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order</span>
          </button>
        </div>
      </div>

      {/* PO Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Items Count</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date Placed</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">Loading purchase orders...</td>
                </tr>
              ) : purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <EmptyState title="No purchase orders found" />
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{po.poNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {po.supplierId?.name || 'Vendor'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{po.items?.length} items</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{formatPrice(po.grandTotal)}</td>
                    <td className="py-3 px-4">
                      <Badge variant={po.status === 'Received' ? 'success' : po.status === 'Ordered' ? 'warning' : 'neutral'}>
                        {po.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(po.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {po.status === 'Ordered' ? (
                        <button
                          onClick={() => handleReceivePO(po._id)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] shadow-2xs inline-flex items-center space-x-1"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>Receive Goods</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">Stock Updated</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Purchase Order"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreatePO} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Supplier</label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              {suppliers.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-700">Order Items</label>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-[11px] font-bold text-amber-600 hover:underline flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
              {poItems.map((item, idx) => (
                <div key={idx} className="flex items-center space-x-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <select
                    value={item.ingredientId}
                    onChange={(e) => handleUpdateItemRow(idx, 'ingredientId', e.target.value)}
                    className="flex-1 p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    {ingredients.map((ing) => (
                      <option key={ing._id} value={ing._id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => handleUpdateItemRow(idx, 'quantity', Number(e.target.value))}
                    className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    placeholder="Qty"
                  />

                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.unitPrice}
                    onChange={(e) => handleUpdateItemRow(idx, 'unitPrice', Number(e.target.value))}
                    className="w-20 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    placeholder="Price"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
                    className="p-1 text-rose-500 hover:bg-rose-100 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              placeholder="e.g. Standard delivery"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-xs"
          >
            Issue Purchase Order
          </button>
        </form>
      </Modal>
    </div>
  );
};