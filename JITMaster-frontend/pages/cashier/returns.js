import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { toast } from 'react-hot-toast';
import { Search, RotateCcw, Check, AlertTriangle } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

const reasons = ['Damaged item', 'Wrong item', 'Customer changed mind', 'Billing mistake', 'Price mistake', 'Expired item', 'Other'];

export default function Returns() {
  const router = useRouter();
  const autoSearched = useRef(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [sale, setSale] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [reason, setReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('cash');
  const [processing, setProcessing] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (router.query.invoice && !autoSearched.current) {
      autoSearched.current = true;
      setInvoiceSearch(router.query.invoice);
    }
  }, [router.query]);

  const searchInvoice = async () => {
    if (!invoiceSearch.trim()) return;
    setSearching(true);
    try {
      const res = await api.get(`/sales?search=${invoiceSearch}&limit=1`);
      const data = res.data?.data || res.data;
      const found = data.sales?.[0];
      if (!found) { toast.error('Invoice not found'); setSale(null); return; }
      if (found.status === 'voided') { toast.error('This sale has been voided'); setSale(null); return; }
      if (found.status === 'returned') { toast.error('All items from this sale have already been returned'); setSale(null); return; }

      let alreadyReturnedMap = {};
      try {
        const retRes = await api.get(`/sales-returns?search=${found.invoiceNumber}&limit=100`);
        const retData = retRes.data?.data || retRes.data;
        for (const ret of (retData.returns || [])) {
          for (const item of ret.items) {
            const key = item.productId?._id || item.productId;
            alreadyReturnedMap[key] = (alreadyReturnedMap[key] || 0) + item.quantity;
          }
        }
      } catch {}

      const itemsWithReturnable = found.items.map((i) => {
        const productId = i.productId?._id || i.productId;
        const alreadyReturned = alreadyReturnedMap[productId] || 0;
        const returnable = Math.max(0, i.quantity - alreadyReturned);
        return { ...i, alreadyReturned, returnable, returnQty: 0, selected: false };
      });

      const hasReturnable = itemsWithReturnable.some((i) => i.returnable > 0);
      if (!hasReturnable) {
        toast.error('All items from this sale have already been returned');
        setSale(null);
        return;
      }

      setSale(found);
      setReturnItems(itemsWithReturnable);
    } catch { toast.error('Search failed'); }
    finally { setSearching(false); }
  };

  const toggleItem = (idx) => {
    setReturnItems((prev) => prev.map((item, i) => {
      if (i !== idx) return item;
      if (item.returnable <= 0) return item;
      return { ...item, selected: !item.selected, returnQty: item.selected ? 0 : item.returnable };
    }));
  };

  const updateReturnQty = (idx, qty) => {
    setReturnItems((prev) => prev.map((item, i) => i === idx ? { ...item, returnQty: Math.min(Math.max(0, qty), item.returnable) } : item));
  };

  const selectedItems = returnItems.filter((i) => i.selected && i.returnQty > 0);
  const returnTotal = selectedItems.reduce((s, i) => s + i.unitPrice * i.returnQty, 0);

  const handleReturn = async () => {
    if (selectedItems.length === 0) { toast.error('Select items to return'); return; }
    if (!reason) { toast.error('Please select a reason'); return; }

    setProcessing(true);
    try {
      await api.post('/sales-returns', {
        saleId: sale._id,
        items: selectedItems.map((i) => ({ productId: i.productId._id || i.productId, quantity: i.returnQty })),
        refundMethod,
        reason,
      });
      toast.success('Return processed successfully');
      setSale(null); setReturnItems([]); setInvoiceSearch(''); setReason('');
    } catch (e) { toast.error(e.response?.data?.message || 'Return failed'); }
    finally { setProcessing(false); }
  };

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['cashier', 'admin']}>
      <Layout title="Returns">
        <PageHeader title="Sales Returns" description="Process item returns and refunds" />

        {/* Search Invoice */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={invoiceSearch} onChange={(e) => setInvoiceSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchInvoice()}
                placeholder="Enter invoice number (e.g. INV-2026-00001)"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <button onClick={searchInvoice} disabled={searching}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium transition">
              {searching ? 'Searching...' : 'Find'}
            </button>
          </div>
        </div>

        {/* Sale Detail + Return Form */}
        {sale && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{sale.invoiceNumber}</h3>
                <p className="text-sm text-slate-500">Customer: {sale.customerName || 'Walk-in'} | Status: <Badge variant={sale.status === 'completed' ? 'success' : sale.status === 'partially_returned' ? 'warning' : 'default'}>{sale.status}</Badge></p>
              </div>
              <p className="text-xl font-bold text-slate-900 dark:text-white">Rs {sale.grandTotal?.toLocaleString()}</p>
            </div>

            <table className="w-full mb-4">
              <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 w-10">Return</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Product</th>
                <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Sold</th>
                <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Returned</th>
                <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Returnable</th>
                <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Return Qty</th>
                <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500">Refund</th>
              </tr></thead>
              <tbody>
                {returnItems.map((item, i) => {
                  const fullyReturned = item.returnable <= 0;
                  return (
                    <tr key={i} className={`border-b border-slate-100 dark:border-slate-700/50 ${fullyReturned ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={item.selected} onChange={() => toggleItem(i)}
                          disabled={fullyReturned} className="rounded" />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-sm text-slate-900 dark:text-white">{item.productName}</p>
                        {fullyReturned && <span className="text-xs text-red-500 flex items-center gap-1 mt-0.5"><AlertTriangle className="w-3 h-3" /> Fully returned</span>}
                      </td>
                      <td className="px-4 py-3 text-center text-sm">{item.quantity}</td>
                      <td className="px-4 py-3 text-center text-sm font-medium text-red-500">{item.alreadyReturned > 0 ? item.alreadyReturned : '-'}</td>
                      <td className="px-4 py-3 text-center text-sm font-semibold">{fullyReturned ? <Badge variant="danger">0</Badge> : <Badge variant="success">{item.returnable}</Badge>}</td>
                      <td className="px-4 py-3 text-center">
                        {item.selected && !fullyReturned ? (
                          <input type="number" min="1" max={item.returnable} value={item.returnQty}
                            onChange={(e) => updateReturnQty(i, parseInt(e.target.value) || 0)}
                            className="w-16 text-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 py-1 text-sm text-slate-900 dark:text-white" />
                        ) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-medium">
                        {item.selected && !fullyReturned ? `Rs ${(item.unitPrice * item.returnQty).toLocaleString()}` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {selectedItems.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
                    <select value={reason} onChange={(e) => setReason(e.target.value)} className={ic}>
                      <option value="">Select reason</option>{reasons.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Refund Method</label>
                    <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className={ic}>
                      <option value="cash">Cash</option><option value="card">Card</option><option value="credit">Store Credit</option>
                    </select></div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-bold text-slate-900 dark:text-white">Refund Total: <span className="text-red-600">Rs {returnTotal.toLocaleString()}</span></p>
                  <button onClick={handleReturn} disabled={processing}
                    className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-medium transition">
                    <RotateCcw className="w-4 h-4" /> {processing ? 'Processing...' : 'Process Return'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
