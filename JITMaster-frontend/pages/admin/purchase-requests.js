import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Check, X, MessageSquare } from 'lucide-react';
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

export default function AdminPurchaseRequests() {
  const [data, setData] = useState({ requests: [], total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/purchase-requests?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load requests'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);

  const handleApprove = async (id) => {
    setProcessing(true);
    try {
      await api.patch(`/purchase-requests/${id}/approve`, { reviewNotes });
      toast.success('Request approved');
      setReviewModal(null); setReviewNotes(''); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setProcessing(false); }
  };

  const handleReject = async (id) => {
    if (!reviewNotes.trim()) { toast.error('Please provide a reason for rejection'); return; }
    setProcessing(true);
    try {
      await api.patch(`/purchase-requests/${id}/reject`, { reviewNotes });
      toast.success('Request rejected');
      setReviewModal(null); setReviewNotes(''); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setProcessing(false); }
  };

  const columns = useMemo(() => [
    { accessorKey: 'requestNumber', header: 'Request #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.requestNumber}</span> },
    { id: 'product', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.productId?.name}</p><p className="text-xs text-slate-400">{row.original.productId?.sku}</p></div> },
    { accessorKey: 'requestedQuantity', header: 'Qty' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant={priorityColors[row.original.priority]}>{row.original.priority}</Badge> },
    { id: 'requestedBy', header: 'Requested By', cell: ({ row }) => `${row.original.requestedBy?.firstName || ''} ${row.original.requestedBy?.lastName || ''}` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'date', header: 'Date', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
    { id: 'actions', header: 'Actions', cell: ({ row }) => row.original.status === 'pending' ? (
      <div className="flex gap-1">
        <button onClick={() => { setReviewModal(row.original); setReviewNotes(''); }} className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600" title="Review"><MessageSquare className="w-4 h-4" /></button>
      </div>
    ) : <span className="text-xs text-slate-400">Reviewed</span> },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Purchase Requests">
        <PageHeader title="Purchase Requests" description="Review and manage purchase requests" />

        <div className="flex gap-3 mb-4">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <DataTable data={data.requests} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No purchase requests" />

        {/* Review Modal */}
        <Modal isOpen={!!reviewModal} onClose={() => setReviewModal(null)} title={`Review ${reviewModal?.requestNumber}`}>
          {reviewModal && (
            <div className="space-y-4">
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-slate-500">Product</span><span className="font-medium text-slate-900 dark:text-white">{reviewModal.productId?.name}</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Quantity</span><span className="font-medium">{reviewModal.requestedQuantity}</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Current Stock</span><span className="font-medium">{reviewModal.productId?.currentQuantity}</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Reorder Level</span><span className="font-medium">{reviewModal.productId?.reorderLevel}</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Priority</span><Badge variant={priorityColors[reviewModal.priority]}>{reviewModal.priority}</Badge></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Reason</span><span className="font-medium max-w-[200px] text-right">{reviewModal.reason}</span></div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Review Notes</label>
                <textarea value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} rows={3} placeholder="Add notes (required for rejection)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>

              <div className="flex gap-3">
                <button onClick={() => handleApprove(reviewModal._id)} disabled={processing}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-xl font-medium text-sm transition">
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button onClick={() => handleReject(reviewModal._id)} disabled={processing}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-medium text-sm transition">
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            </div>
          )}
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
