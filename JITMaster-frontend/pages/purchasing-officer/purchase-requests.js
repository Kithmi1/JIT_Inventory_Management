import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

const priorityColors = { low: 'default', medium: 'info', high: 'warning', urgent: 'danger' };
const statusColors = { pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'default' };

export default function POPurchaseRequests() {
  const router = useRouter();
  const [data, setData] = useState({ requests: [], total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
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
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/purchase-requests?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);
  useEffect(() => { api.get('/products?limit=200').then((r) => setProducts((r.data?.data || r.data)?.products || [])).catch(() => {}); }, []);

  const onSubmit = async (formData) => {
    setSaving(true);
    try {
      await api.post('/purchase-requests', { productId: formData.productId, requestedQuantity: Number(formData.requestedQuantity), reason: formData.reason, priority: formData.priority || 'medium' });
      toast.success('Request created'); setModalOpen(false); reset(); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const columns = useMemo(() => [
    { accessorKey: 'requestNumber', header: 'Request #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.requestNumber}</span> },
    { id: 'product', header: 'Product', cell: ({ row }) => row.original.productId?.name },
    { accessorKey: 'requestedQuantity', header: 'Qty' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant={priorityColors[row.original.priority]}>{row.original.priority}</Badge> },
    { id: 'by', header: 'Requested By', cell: ({ row }) => `${row.original.requestedBy?.firstName || ''} ${row.original.requestedBy?.lastName || ''}` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'date', header: 'Date', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
    { id: 'actions', header: 'Actions', cell: ({ row }) => row.original.status === 'approved' ? (
      <button
        onClick={() => router.push({
          pathname: '/purchasing-officer/purchase-orders',
          query: {
            prId: row.original._id,
            productId: row.original.productId?._id || '',
            quantity: row.original.requestedQuantity,
            supplierId: row.original.supplierId?._id || '',
          },
        })}
        className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
      >
        Create PO
      </button>
    ) : null },
  ], [router]);

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Purchase Requests">
        <PageHeader title="Purchase Requests" description="View and create purchase requests"
          action={<button onClick={() => { reset({ productId: '', requestedQuantity: '', reason: '', priority: 'medium' }); setModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25"><Plus className="w-4 h-4" /> New Request</button>} />

        <div className="flex gap-3 mb-4">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </select>
        </div>

        <DataTable data={data.requests} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No requests" />

        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Purchase Request">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Product *</label>
              <select {...register('productId', { required: 'Required' })} className={ic}>
                <option value="">Select product</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name} - Stock: {p.currentQuantity}</option>)}
              </select></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Quantity *</label>
                <input type="number" min="1" {...register('requestedQuantity', { required: 'Required' })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Priority</label>
                <select {...register('priority')} className={ic}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
              <textarea {...register('reason', { required: 'Required' })} rows={3} className={ic + ' resize-none'} /></div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Creating...' : 'Submit'}</button>
              <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
