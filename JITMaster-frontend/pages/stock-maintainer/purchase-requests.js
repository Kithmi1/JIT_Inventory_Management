import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, FileText } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

const priorityColors = { low: 'default', medium: 'info', high: 'warning', urgent: 'danger' };
const statusColors = { pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'default' };

export default function StockMaintainerPurchaseRequests() {
  const { user } = useAuthStore();
  const [data, setData] = useState({ requests: [], total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const limit = 10;

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      const userId = user?.id || user?._id;
      if (userId) params.set('requestedBy', userId);
      const res = await api.get(`/purchase-requests?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load requests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user?.id || user?._id) fetchData(); }, [page, user]);
  useEffect(() => {
    api.get('/products?limit=200').then((r) => setProducts((r.data?.data || r.data)?.products || [])).catch(() => {});
  }, []);

  const onSubmit = async (formData) => {
    setSaving(true);
    try {
      await api.post('/purchase-requests', {
        productId: formData.productId,
        requestedQuantity: Number(formData.requestedQuantity),
        reason: formData.reason,
        priority: formData.priority || 'medium',
      });
      toast.success('Purchase request created');
      setModalOpen(false); reset(); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const columns = useMemo(() => [
    { accessorKey: 'requestNumber', header: 'Request #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.requestNumber}</span> },
    { id: 'product', header: 'Product', cell: ({ row }) => row.original.productId?.name || '-' },
    { accessorKey: 'requestedQuantity', header: 'Qty' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant={priorityColors[row.original.priority]}>{row.original.priority}</Badge> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'date', header: 'Date', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
    { id: 'review', header: 'Review Notes', cell: ({ row }) => <span className="text-xs text-slate-400 truncate max-w-[150px] block">{row.original.reviewNotes || '-'}</span> },
  ], []);

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="Purchase Requests">
        <PageHeader title="My Purchase Requests" description="Create and track your purchase requests"
          action={<button onClick={() => { reset({ productId: '', requestedQuantity: '', reason: '', priority: 'medium' }); setModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25"><Plus className="w-4 h-4" /> New Request</button>} />

        <DataTable data={data.requests} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No requests yet" emptyDescription="Create your first purchase request" />

        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Purchase Request">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Product *</label>
              <select {...register('productId', { required: 'Required' })} className={ic}>
                <option value="">Select product</option>
                {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku}) - Stock: {p.currentQuantity}</option>)}
              </select>
              {errors.productId && <p className="text-red-500 text-xs mt-1">{errors.productId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Quantity *</label>
                <input type="number" min="1" {...register('requestedQuantity', { required: 'Required', min: 1 })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                <select {...register('priority')} className={ic}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
                </select></div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
              <textarea {...register('reason', { required: 'Required' })} rows={3} placeholder="Why is this purchase needed?" className={ic + ' resize-none'} /></div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Submitting...' : 'Submit Request'}</button>
              <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
