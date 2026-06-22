import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Eye, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/router';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

const statusColors = { completed: 'success', voided: 'danger', returned: 'warning', 'partially-returned': 'info' };
const statusLabels = { completed: 'Completed', voided: 'Voided', returned: 'Returned', 'partially-returned': 'Partially Returned' };

export default function SalesHistory() {
  const router = useRouter();
  const [data, setData] = useState({ sales: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [returnHistory, setReturnHistory] = useState([]);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/sales?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load sales'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);
  useEffect(() => { const t = setTimeout(() => { setPage(1); fetchData(); }, 300); return () => clearTimeout(t); }, [search]);

  const openDetail = async (sale) => {
    setDetail(sale);
    setReturnHistory([]);
    if (sale.status === 'returned' || sale.status === 'partially-returned') {
      try {
        const res = await api.get(`/sales-returns?search=${sale.invoiceNumber}&limit=50`);
        const retData = res.data?.data || res.data;
        setReturnHistory(retData.returns || []);
      } catch {}
    }
  };

  const alreadyReturnedMap = useMemo(() => {
    const map = {};
    for (const ret of returnHistory) {
      for (const item of ret.items) {
        const key = item.productId?._id || item.productId;
        map[key] = (map[key] || 0) + item.quantity;
      }
    }
    return map;
  }, [returnHistory]);

  const handleReturn = (sale) => {
    router.push({ pathname: '/cashier/returns', query: { invoice: sale.invoiceNumber } });
  };

  const columns = useMemo(() => [
    { accessorKey: 'invoiceNumber', header: 'Invoice', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.invoiceNumber}</span> },
    { id: 'date', header: 'Date', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY HH:mm') },
    { id: 'items', header: 'Items', cell: ({ row }) => row.original.items?.length || 0 },
    { accessorKey: 'grandTotal', header: 'Total', cell: ({ row }) => <span className="font-semibold">Rs {row.original.grandTotal?.toLocaleString()}</span> },
    { id: 'payment', header: 'Payment', cell: ({ row }) => <Badge variant="info">{row.original.payments?.[0]?.method || '-'}</Badge> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => row.original.customerName || 'Walk-in' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{statusLabels[row.original.status] || row.original.status}</Badge> },
    { id: 'cashier', header: 'Cashier', cell: ({ row }) => `${row.original.cashierId?.firstName || ''} ${row.original.cashierId?.lastName || ''}` },
    { id: 'actions', header: '', cell: ({ row }) => (
      <div className="flex gap-1">
        <button onClick={() => openDetail(row.original)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-blue-600" title="View"><Eye className="w-4 h-4" /></button>
        {row.original.status !== 'voided' && row.original.status !== 'returned' && (
          <button onClick={() => handleReturn(row.original)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500" title="Return"><RotateCcw className="w-4 h-4" /></button>
        )}
      </div>
    )},
  ], []);

  return (
    <ProtectedRoute allowedRoles={['cashier', 'admin']}>
      <Layout title="Sales History">
        <PageHeader title="Sales History" description="View all POS transactions" />
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by invoice, customer..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            <option value="completed">Completed</option>
            <option value="partially-returned">Partially Returned</option>
            <option value="returned">Returned</option>
            <option value="voided">Voided</option>
          </select>
        </div>
        <DataTable data={data.sales} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No sales yet" />

        {/* Detail Modal */}
        <Modal isOpen={!!detail} onClose={() => setDetail(null)} title={`Invoice ${detail?.invoiceNumber}`} size="lg">
          {detail && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-500 block">Date</span>{dayjs(detail.createdAt).format('DD/MM/YYYY HH:mm')}</div>
                <div><span className="text-slate-500 block">Status</span><Badge variant={statusColors[detail.status]}>{statusLabels[detail.status] || detail.status}</Badge></div>
                <div><span className="text-slate-500 block">Customer</span>{detail.customerName || 'Walk-in'}</div>
                <div><span className="text-slate-500 block">Payment</span>{detail.payments?.map((p) => `${p.method}: Rs ${p.amount.toLocaleString()}`).join(', ')}</div>
              </div>

              {/* Items Table */}
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 dark:border-slate-600">
                    <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Product</th>
                    <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Qty</th>
                    {returnHistory.length > 0 && <th className="px-4 py-2 text-center text-xs font-semibold text-slate-500">Returned</th>}
                    <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500">Price</th>
                    <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500">Total</th>
                  </tr></thead>
                  <tbody>
                    {detail.items?.map((item, i) => {
                      const productId = item.productId?._id || item.productId;
                      const returned = alreadyReturnedMap[productId] || 0;
                      return (
                        <tr key={i} className="border-b border-slate-100 dark:border-slate-600/50">
                          <td className="px-4 py-2 font-medium">{item.productName}</td>
                          <td className="px-4 py-2 text-center">{item.quantity}</td>
                          {returnHistory.length > 0 && (
                            <td className="px-4 py-2 text-center">
                              {returned > 0 ? (
                                <Badge variant={returned >= item.quantity ? 'danger' : 'warning'}>{returned}</Badge>
                              ) : '-'}
                            </td>
                          )}
                          <td className="px-4 py-2 text-right">Rs {item.unitPrice?.toLocaleString()}</td>
                          <td className="px-4 py-2 text-right font-semibold">Rs {item.lineTotal?.toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="text-right space-y-1 text-sm">
                <div className="flex justify-end gap-8"><span className="text-slate-500">Subtotal</span><span className="font-medium">Rs {detail.subtotal?.toLocaleString()}</span></div>
                {detail.discountTotal > 0 && <div className="flex justify-end gap-8"><span className="text-slate-500">Discount</span><span className="text-green-600">-Rs {detail.discountTotal?.toLocaleString()}</span></div>}
                <div className="flex justify-end gap-8 text-lg"><span className="font-bold">Grand Total</span><span className="font-bold text-blue-600">Rs {detail.grandTotal?.toLocaleString()}</span></div>
                {detail.changeAmount > 0 && <div className="flex justify-end gap-8"><span className="text-slate-500">Change</span><span>Rs {detail.changeAmount?.toLocaleString()}</span></div>}
              </div>

              {/* Return History */}
              {returnHistory.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-3">Return History</h4>
                  <div className="space-y-2">
                    {returnHistory.map((ret) => (
                      <div key={ret._id} className="bg-red-50 dark:bg-red-900/10 rounded-xl p-3 border border-red-100 dark:border-red-900/30">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-sm font-medium text-red-700 dark:text-red-400">{ret.returnNumber}</span>
                          <span className="text-xs text-slate-500">{dayjs(ret.createdAt).format('DD/MM/YYYY HH:mm')}</span>
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-300">
                          {ret.items?.map((ri, idx) => (
                            <span key={idx}>{ri.productName} x{ri.quantity}{idx < ret.items.length - 1 ? ', ' : ''}</span>
                          ))}
                        </div>
                        <div className="flex items-center justify-between mt-1 text-xs">
                          <span className="text-slate-500">Reason: {ret.reason} | Refund: {ret.refundMethod}</span>
                          <span className="font-semibold text-red-600">-Rs {ret.returnTotal?.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Return button in modal */}
              {detail.status !== 'voided' && detail.status !== 'returned' && (
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                  <button onClick={() => { setDetail(null); handleReturn(detail); }}
                    className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-medium text-sm transition">
                    <RotateCcw className="w-4 h-4" /> Process Return
                  </button>
                </div>
              )}
            </div>
          )}
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
