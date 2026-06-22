import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Eye, Truck } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

const statusColors = { draft: 'default', sent: 'info', confirmed: 'info', shipped: 'purple', delivered: 'success', cancelled: 'danger' };
const statusFlow = { draft: 'sent', sent: 'confirmed', confirmed: 'shipped', shipped: 'delivered' };

export default function AdminPurchaseOrders() {
  const [data, setData] = useState({ orders: [], total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailModal, setDetailModal] = useState(null);
  const [processing, setProcessing] = useState(false);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/purchase-orders?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);

  const advanceStatus = async (id, nextStatus) => {
    setProcessing(true);
    try {
      await api.patch(`/purchase-orders/${id}/status`, { status: nextStatus });
      toast.success(`Status updated to ${nextStatus}`);
      setDetailModal(null); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setProcessing(false); }
  };

  const receiveOrder = async (id) => {
    setProcessing(true);
    try {
      const res = await api.post(`/purchase-orders/${id}/receive`);
      const result = res.data?.data || res.data;
      toast.success(`Order received! ${result.received?.length || 0} items added to stock`);
      setDetailModal(null); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setProcessing(false); }
  };

  const columns = useMemo(() => [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.orderNumber}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => <p className="font-medium text-slate-900 dark:text-white">{row.original.supplierId?.companyName}</p> },
    { id: 'items', header: 'Items', cell: ({ row }) => row.original.items?.length || 0 },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => `Rs ${row.original.totalAmount?.toLocaleString()}` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'date', header: 'Created', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (
      <button onClick={() => setDetailModal(row.original)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-blue-600"><Eye className="w-4 h-4" /></button>
    )},
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Purchase Orders">
        <PageHeader title="Purchase Orders" description="Track and manage purchase orders" />

        <div className="flex gap-3 mb-4">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            {['draft', 'sent', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <DataTable data={data.orders} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No purchase orders" />

        {/* Detail Modal */}
        <Modal isOpen={!!detailModal} onClose={() => setDetailModal(null)} title={`Order ${detailModal?.orderNumber}`} size="lg">
          {detailModal && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-500 block">Supplier</span><span className="font-medium text-slate-900 dark:text-white">{detailModal.supplierId?.companyName}</span></div>
                <div><span className="text-slate-500 block">Status</span><Badge variant={statusColors[detailModal.status]}>{detailModal.status}</Badge></div>
                <div><span className="text-slate-500 block">Total Amount</span><span className="font-bold text-lg text-slate-900 dark:text-white">Rs {detailModal.totalAmount?.toLocaleString()}</span></div>
                <div><span className="text-slate-500 block">Created</span><span>{dayjs(detailModal.createdAt).format('DD/MM/YYYY')}</span></div>
              </div>

              <div>
                <h4 className="font-medium text-slate-900 dark:text-white mb-2">Order Items</h4>
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-slate-200 dark:border-slate-600">
                      <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Product</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Qty</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Unit Price</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500">Total</th>
                    </tr></thead>
                    <tbody>
                      {detailModal.items?.map((item, i) => (
                        <tr key={i} className="border-b border-slate-100 dark:border-slate-600/50">
                          <td className="px-4 py-2 font-medium">{item.productId?.name || 'Product'}</td>
                          <td className="px-4 py-2">{item.quantity}</td>
                          <td className="px-4 py-2">Rs {item.unitPrice?.toLocaleString()}</td>
                          <td className="px-4 py-2 font-medium">Rs {item.totalPrice?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Status Actions */}
              <div className="flex gap-3 pt-2">
                {statusFlow[detailModal.status] && (
                  <button onClick={() => advanceStatus(detailModal._id, statusFlow[detailModal.status])} disabled={processing}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">
                    <Truck className="w-4 h-4" /> Mark as {statusFlow[detailModal.status]}
                  </button>
                )}
                {(detailModal.status === 'shipped' || detailModal.status === 'confirmed') && (
                  <button onClick={() => receiveOrder(detailModal._id)} disabled={processing}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-xl font-medium text-sm transition">
                    Receive & Stock In
                  </button>
                )}
              </div>
            </div>
          )}
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
