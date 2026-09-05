import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useRestaurant } from '../context/RestaurantContext';
import { useNotifications } from '../context/NotificationContext';
import { Modal, Badge, EmptyState } from '../components/common/CommonComponents';
import { CreditCard, Search, Printer, Eye, RefreshCw } from 'lucide-react';

export const BillingPage = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  const { formatPrice, restaurant } = useRestaurant();
  const { showToast } = useNotifications();

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (methodFilter) params.append('paymentMethod', methodFilter);

      const res = await api.get(`/billing/payments?${params.toString()}`);
      if (res.data.success) {
        setPayments(res.data.data);
      }
    } catch (err) {
      showToast('Failed to load payments ledger', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [methodFilter]);

  const handleViewReceipt = async (invoiceNumber) => {
    try {
      const res = await api.get(`/billing/invoice/${invoiceNumber}`);
      if (res.data.success) {
        setSelectedInvoice(res.data.data);
        setIsReceiptOpen(true);
      }
    } catch (err) {
      showToast('Failed to fetch invoice receipt', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-amber-500" />
            <span>Billing & Invoices Ledger</span>
          </h1>
          <p className="text-xs text-slate-500">Official tax invoices, payment methods, and printable customer receipts</p>
        </div>
        <button
          onClick={fetchPayments}
          className="self-start sm:self-auto px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search invoice #, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchPayments()}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          {['', 'Cash', 'Card', 'UPI', 'Split'].map((method) => (
            <button
              key={method}
              onClick={() => setMethodFilter(method)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                methodFilter === method
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {method || 'All Payments'}
            </button>
          ))}
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Order Ref</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">Loading billing ledger...</td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center">
                    <EmptyState title="No invoice payments found" />
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{p.invoiceNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.customerName}</td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{p.orderId?.orderNumber || 'Direct'}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px]">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="success">{p.paymentStatus}</Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(p.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900 text-right">
                      {formatPrice(p.grandTotal)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleViewReceipt(p.invoiceNumber)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center space-x-1"
                        title="View Printable Receipt"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-semibold">Print</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      <Modal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        title="Official Tax Invoice & Receipt"
        maxWidth="max-w-sm"
      >
        {selectedInvoice && (
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px] space-y-3">
            {/* Restaurant Details */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="font-black text-sm uppercase">{selectedInvoice.restaurant?.name}</h2>
              <p className="text-[10px] text-slate-600">{selectedInvoice.restaurant?.address?.street}, {selectedInvoice.restaurant?.address?.city}</p>
              <p className="text-[10px] text-slate-600">Phone: {selectedInvoice.restaurant?.phone}</p>
              <p className="text-[10px] text-slate-600">GST / Tax ID: {selectedInvoice.restaurant?.gstNumber}</p>
            </div>

            {/* Invoice Info */}
            <div className="space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span>INVOICE #:</span>
                <strong>{selectedInvoice.payment?.invoiceNumber}</strong>
              </div>
              <div className="flex justify-between">
                <span>DATE:</span>
                <span>{new Date(selectedInvoice.payment?.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>CUSTOMER:</span>
                <span>{selectedInvoice.payment?.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>CASHIER:</span>
                <span>{selectedInvoice.payment?.cashierId?.name || 'Front Desk'}</span>
              </div>
            </div>

            {/* Items */}
            <div className="pt-2 border-t border-dashed border-slate-300 space-y-1">
              {selectedInvoice.payment?.orderId?.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{item.quantity}x {item.name}</span>
                  <span>{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="pt-2 border-t border-dashed border-slate-300 space-y-1 text-right">
              <div className="flex justify-between">
                <span>SUBTOTAL:</span>
                <span>{formatPrice(selectedInvoice.payment?.subtotal)}</span>
              </div>
              {selectedInvoice.payment?.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>DISCOUNT:</span>
                  <span>-{formatPrice(selectedInvoice.payment?.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>TAX ({restaurant?.taxPercentage}%):</span>
                <span>{formatPrice(selectedInvoice.payment?.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-400">
                <span>TOTAL:</span>
                <span>{formatPrice(selectedInvoice.payment?.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-600">
                <span>PAID VIA:</span>
                <span>{selectedInvoice.payment?.paymentMethod} ({selectedInvoice.payment?.paymentStatus})</span>
              </div>
            </div>

            <div className="text-center pt-3 border-t border-dashed border-slate-300 text-[10px] text-slate-500">
              {selectedInvoice.restaurant?.receiptFooterNote || 'Thank you for your dining visit!'}
            </div>

            <button
              onClick={() => window.print()}
              className="w-full mt-3 py-2 bg-slate-900 text-white font-bold rounded-lg text-xs flex items-center justify-center space-x-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Browser Copy</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};