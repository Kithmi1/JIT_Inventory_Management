import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, Zap } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

export default function ReorderRules() {
  const [data, setData] = useState({ rules: [], total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const limit = 10;

  const { register, handleSubmit, reset } = useForm();

  const fetchData = async () => {
    setLoading(true);
    try { const res = await api.get(`/reorder/rules?page=${page}&limit=${limit}`); setData(res.data?.data || res.data); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => { api.get('/products?limit=200').then((r) => setProducts((r.data?.data || r.data)?.products || [])).catch(() => {}); }, []);

  const onSubmit = async (fd) => {
    setSaving(true);
    try {
      const payload = { productId: fd.productId, minStockLevel: Number(fd.minStockLevel), reorderPoint: Number(fd.reorderPoint), reorderQuantity: Number(fd.reorderQuantity), maxStockLevel: fd.maxStockLevel ? Number(fd.maxStockLevel) : undefined, leadTimeDays: Number(fd.leadTimeDays || 7), autoCreatePurchaseRequest: fd.autoCreatePurchaseRequest === 'true' || fd.autoCreatePurchaseRequest === true };
      if (editing) { await api.patch(`/reorder/rules/${editing.productId?._id || editing.productId}`, payload); toast.success('Rule updated'); }
      else { await api.post('/reorder/rules', payload); toast.success('Rule created'); }
      setModalOpen(false); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (productId) => {
    if (!confirm('Delete this reorder rule?')) return;
    try { await api.delete(`/reorder/rules/${productId}`); toast.success('Deleted'); fetchData(); }
    catch { toast.error('Failed'); }
  };

  const triggerCheck = async () => {
    setChecking(true);
    try { const res = await api.post('/reorder/check'); const d = res.data?.data || res.data; toast.success(`Check complete! ${d.suggestionsCreated} new suggestions`); }
    catch { toast.error('Failed to run check'); }
    finally { setChecking(false); }
  };

  const columns = useMemo(() => [
    { id: 'product', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.productId?.name}</p><p className="text-xs text-slate-400">{row.original.productId?.sku} | Stock: {row.original.productId?.currentQuantity}</p></div> },
    { accessorKey: 'reorderPoint', header: 'Reorder Point' },
    { accessorKey: 'reorderQuantity', header: 'Reorder Qty' },
    { accessorKey: 'minStockLevel', header: 'Min Stock' },
    { accessorKey: 'leadTimeDays', header: 'Lead Time', cell: ({ row }) => `${row.original.leadTimeDays}d` },
    { id: 'auto', header: 'Auto PR', cell: ({ row }) => <Badge variant={row.original.autoCreatePurchaseRequest ? 'success' : 'default'}>{row.original.autoCreatePurchaseRequest ? 'Yes' : 'No'}</Badge> },
    { accessorKey: 'isActive', header: 'Active', cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'default'}>{row.original.isActive ? 'Active' : 'Off'}</Badge> },
    { id: 'actions', header: '', cell: ({ row }) => <div className="flex gap-1">
      <button onClick={() => { setEditing(row.original); reset({ productId: row.original.productId?._id, minStockLevel: row.original.minStockLevel, reorderPoint: row.original.reorderPoint, reorderQuantity: row.original.reorderQuantity, maxStockLevel: row.original.maxStockLevel || '', leadTimeDays: row.original.leadTimeDays, autoCreatePurchaseRequest: row.original.autoCreatePurchaseRequest }); setModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"><Pencil className="w-4 h-4" /></button>
      <button onClick={() => handleDelete(row.original.productId?._id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"><Trash2 className="w-4 h-4" /></button>
    </div> },
  ], []);

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer', 'purchasing-officer']}>
      <Layout title="JIT Reorder Rules">
        <PageHeader title="JIT Reorder Rules" description="Configure automatic reorder thresholds per product"
          action={<div className="flex gap-2">
            <button onClick={triggerCheck} disabled={checking} className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white rounded-xl font-medium text-sm transition"><Zap className="w-4 h-4" />{checking ? 'Checking...' : 'Run Check Now'}</button>
            <button onClick={() => { setEditing(null); reset({ productId: '', minStockLevel: '', reorderPoint: '', reorderQuantity: 50, maxStockLevel: '', leadTimeDays: 7, autoCreatePurchaseRequest: false }); setModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25"><Plus className="w-4 h-4" /> Add Rule</button>
          </div>} />

        <DataTable data={data.rules} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No reorder rules" emptyDescription="Add rules to enable JIT reorder suggestions" />

        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Reorder Rule' : 'Add Reorder Rule'}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Product *</label>
              <select {...register('productId', { required: true })} disabled={!!editing} className={ic}>
                <option value="">Select product</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
              </select></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reorder Point *</label>
                <input type="number" min="0" {...register('reorderPoint', { required: true })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reorder Quantity *</label>
                <input type="number" min="1" {...register('reorderQuantity', { required: true })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Min Stock Level *</label>
                <input type="number" min="0" {...register('minStockLevel', { required: true })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Lead Time (days)</label>
                <input type="number" min="1" {...register('leadTimeDays')} className={ic} /></div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" {...register('autoCreatePurchaseRequest')} id="autoPR" className="rounded" />
              <label htmlFor="autoPR" className="text-sm text-slate-700 dark:text-slate-300">Auto-create purchase request when triggered</label>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</button>
              <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
