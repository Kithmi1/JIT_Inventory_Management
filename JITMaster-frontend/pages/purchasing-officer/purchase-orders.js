import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { useForm, useFieldArray } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Eye, Truck, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

const statusColors = { draft: 'default', sent: 'info', confirmed: 'info', shipped: 'purple', delivered: 'success', cancelled: 'danger' };

export default function PurchasingOfficerOrders() {
  const router = useRouter();
  const [data, setData] = useState({ orders: [], total: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [createModal, setCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const limit = 10;

  const { register, handleSubmit, control, reset, watch, formState: { errors } } = useForm({
    defaultValues: { supplierId: '', items: [{ productId: '', quantity: '', unitPrice: '' }], expectedDeliveryDate: '', notes: '', purchaseRequestId: '' }
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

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
  useEffect(() => {
    api.get('/suppliers?limit=100').then((r) => setSuppliers((r.data?.data || r.data)?.suppliers || [])).catch(() => {});
    api.get('/products?limit=200').then((r) => setProducts((r.data?.data || r.data)?.products || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    const { prId, productId, quantity, supplierId } = router.query;
    if (prId) {
      reset({
        supplierId: supplierId || '',
        items: [{ productId: productId || '', quantity: quantity || '', unitPrice: '' }],
        expectedDeliveryDate: '',
        notes: '',
        purchaseRequestId: prId,
      });
      setCreateModal(true);
      router.replace('/purchasing-officer/purchase-orders', undefined, { shallow: true });
    }
  }, [router.isReady]);

  const onSubmit = async (formData) => {
    if (!formData.items?.length || !formData.items[0]?.productId) { toast.error('Add at least one item'); return; }
    setSaving(true);
    try {
      await api.post('/purchase-orders', {
        supplierId: formData.supplierId,
        items: formData.items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) })),
        expectedDeliveryDate: formData.expectedDeliveryDate || undefined,
        notes: formData.notes || undefined,
        purchaseRequestId: formData.purchaseRequestId || undefined,
      });
      toast.success('Purchase order created');
      setCreateModal(false); reset(); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const columns = useMemo(() => [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.orderNumber}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => row.original.supplierId?.companyName },
    { id: 'items', header: 'Items', cell: ({ row }) => row.original.items?.length || 0 },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => `Rs ${row.original.totalAmount?.toLocaleString()}` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'date', header: 'Created', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
  ], []);

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Purchase Orders">
        <PageHeader title="Purchase Orders" description="Create and manage purchase orders"
          action={<button onClick={() => { reset({ supplierId: '', items: [{ productId: '', quantity: '', unitPrice: '' }], expectedDeliveryDate: '', notes: '', purchaseRequestId: '' }); setCreateModal(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25"><Plus className="w-4 h-4" /> New Order</button>} />

        <div className="flex gap-3 mb-4">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            {['draft', 'sent', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <DataTable data={data.orders} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No purchase orders" />

        {/* Create PO Modal */}
        <Modal isOpen={createModal} onClose={() => setCreateModal(false)} title="New Purchase Order" size="xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <input type="hidden" {...register('purchaseRequestId')} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Supplier *</label>
                <select {...register('supplierId', { required: 'Required' })} className={ic}>
                  <option value="">Select supplier</option>
                  {suppliers.filter((s) => s.status === 'active').map((s) => <option key={s._id} value={s._id}>{s.companyName}</option>)}
                </select></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Expected Delivery</label>
                <input type="date" {...register('expectedDeliveryDate')} className={ic} /></div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Order Items *</label>
                <button type="button" onClick={() => append({ productId: '', quantity: '', unitPrice: '' })}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium">+ Add Item</button>
              </div>
              <div className="space-y-2">
                {fields.map((field, i) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <select {...register(`items.${i}.productId`, { required: true })} className={ic}>
                        <option value="">Product</option>
                        {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <input type="number" min="1" {...register(`items.${i}.quantity`, { required: true })} placeholder="Qty" className={ic} />
                    </div>
                    <div className="col-span-3">
                      <input type="number" min="0" {...register(`items.${i}.unitPrice`, { required: true })} placeholder="Price" className={ic} />
                    </div>
                    <div className="col-span-1">
                      {fields.length > 1 && <button type="button" onClick={() => remove(i)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
              <textarea {...register('notes')} rows={2} className={ic + ' resize-none'} /></div>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Creating...' : 'Create Order'}</button>
              <button type="button" onClick={() => setCreateModal(false)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
