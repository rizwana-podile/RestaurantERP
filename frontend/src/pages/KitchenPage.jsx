import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import { ChefHat, Clock, CheckCircle2, Flame, RefreshCw } from 'lucide-react';

export const KitchenPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useNotifications();

  const fetchKitchenQueue = async () => {
    try {
      const res = await api.get('/kitchen/orders');
      if (res.data.success) {
        setOrders(res.data.data);
      }
    } catch (err) {
      showToast('Failed to refresh kitchen orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKitchenQueue();
    const interval = setInterval(fetchKitchenQueue, 8000); // 8s live refresh
    return () => clearInterval(interval);
  }, []);

  const handleUpdateKitchenStatus = async (orderId, status) => {
    try {
      const res = await api.put(`/kitchen/orders/${orderId}/status`, { status });
      if (res.data.success) {
        showToast(res.data.message, 'success');
        fetchKitchenQueue();
      }
    } catch (err) {
      showToast('Failed to update kitchen ticket status', 'error');
    }
  };

  const getElapsedTimeInMinutes = (createdAt) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    return Math.floor(diffMs / 60000);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <ChefHat className="w-6 h-6 text-amber-500" />
            <span>Kitchen Display System (KDS)</span>
          </h1>
          <p className="text-xs text-slate-500">Live chef order tickets in FIFO queue</p>
        </div>
        <button
          onClick={fetchKitchenQueue}
          className="self-start sm:self-auto px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Queue ({orders.length})</span>
        </button>
      </div>

      {/* Ticket Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading kitchen tickets...</div>
      ) : orders.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
          <ChefHat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">Kitchen Display is Clear</h3>
          <p className="text-xs text-slate-400 mt-1">All incoming orders have been prepared and served.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {orders.map((order) => {
            const elapsed = getElapsedTimeInMinutes(order.createdAt);
            const isUrgent = elapsed > 15;
            const isWarning = elapsed > 8 && elapsed <= 15;

            return (
              <div
                key={order._id}
                className={`bg-white rounded-2xl border shadow-sm flex flex-col justify-between overflow-hidden ${
                  order.orderStatus === 'Ready'
                    ? 'border-emerald-500/80 ring-2 ring-emerald-500/20'
                    : isUrgent
                    ? 'border-rose-400 ring-2 ring-rose-400/20'
                    : 'border-slate-200'
                }`}
              >
                {/* Ticket Top Banner */}
                <div
                  className={`px-4 py-3 border-b flex items-center justify-between ${
                    order.orderStatus === 'Ready'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : isUrgent
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  <div>
                    <span className="text-sm font-bold">{order.orderNumber}</span>
                    <span className="block text-[11px] font-semibold text-slate-500">
                      {order.tableId ? `Table ${order.tableId.tableNumber} (${order.tableId.section})` : order.orderType}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5 text-xs font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{elapsed}m ago</span>
                  </div>
                </div>

                {/* Items List */}
                <div className="p-4 space-y-2.5 flex-1">
                  {order.kitchenNotes && (
                    <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-[11px] text-amber-900 font-semibold mb-2">
                      Special Note: {order.kitchenNotes}
                    </div>
                  )}

                  <div className="divide-y divide-slate-100">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="py-2 flex items-start justify-between text-xs">
                        <div className="flex items-center space-x-2">
                          <span className="w-6 h-6 rounded-md bg-amber-100 text-amber-900 font-bold flex items-center justify-center text-xs shrink-0">
                            {item.quantity}x
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{item.name}</p>
                            {item.notes && (
                              <span className="text-[10px] text-slate-500 italic block">{item.notes}</span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.status === 'Ready'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'Preparing'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chef Actions */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleUpdateKitchenStatus(order._id, 'Preparing')}
                    disabled={order.orderStatus === 'Preparing' || order.orderStatus === 'Ready'}
                    className="py-2 px-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-40"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Preparing</span>
                  </button>

                  <button
                    onClick={() => handleUpdateKitchenStatus(order._id, 'Ready')}
                    disabled={order.orderStatus === 'Ready'}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-40"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Ready</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};