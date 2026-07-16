import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Check, X } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

const priorityColors = { low: 'default', medium: 'info', high: 'warning', critical: 'danger' };

export default function ReorderSuggestions() {
  const [data, setData] = useState({ suggestions: [], total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/reorder/suggestions?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);

  const handleAccept = async (id) => {
    try { await api.patch(`/reorder/suggestions/${id}/accept`); toast.success('Suggestion accepted'); fetchData(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDismiss = async (id) => {
    try { await api.patch(`/reorder/suggestions/${id}/dismiss`); toast.success('Suggestion dismissed'); fetchData(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const columns = useMemo(() => [
    { id: 'product', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.productId?.name}</p><p className="text-xs text-slate-400">{row.original.productId?.sku}</p></div> },
    { accessorKey: 'currentQuantity', header: 'Current Stock' },
    { accessorKey: 'reorderPoint', header: 'Reorder Point' },
    { accessorKey: 'suggestedQuantity', header: 'Suggested Qty', cell: ({ row }) => <span className="font-semibold text-blue-600">{row.original.suggestedQuantity}</span> },
    { accessorKey: 'estimatedCost', header: 'Est. Cost', cell: ({ row }) => `Rs ${(row.original.estimatedCost || 0).toLocaleString()}` },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant={priorityColors[row.original.priority]}>{row.original.priority}</Badge> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.status === 'pending' ? 'warning' : row.original.status === 'accepted' ? 'success' : 'default'}>{row.original.status}</Badge> },
    { id: 'actions', header: '', cell: ({ row }) => row.original.status === 'pending' ? (
      <div className="flex gap-1">
        <button onClick={() => handleAccept(row.original._id)} className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600" title="Accept"><Check className="w-4 h-4" /></button>
        <button onClick={() => handleDismiss(row.original._id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500" title="Dismiss"><X className="w-4 h-4" /></button>
      </div>
    ) : null },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Reorder Suggestions">
        <PageHeader title="JIT Reorder Suggestions" description="Auto-generated suggestions based on stock levels and reorder rules" />
        <div className="flex gap-3 mb-4">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="dismissed">Dismissed</option>
          </select>
        </div>
        <DataTable data={data.suggestions} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No suggestions" emptyDescription="Suggestions appear when stock drops below reorder points" />
      </Layout>
    </ProtectedRoute>
  );
}
