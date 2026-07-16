import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

export default function AdminProducts() {
  const [data, setData] = useState({ products: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const limit = 10;

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const res = await api.get(`/products?${params}`);
      setData(res.data?.data || res.data);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchData(); }, 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setPage(1); fetchData(); }, [status]);
  useEffect(() => {
    api.get('/suppliers?limit=100').then((r) => setSuppliers((r.data?.data || r.data)?.suppliers || [])).catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingProduct(null);
    reset({ name: '', sku: '', description: '', category: '', unitPrice: '', reorderLevel: '', reorderQuantity: 50, currentQuantity: 0, unit: 'pieces', location: '', soldByWeight: false, supplierId: '' });
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    reset({
      name: product.name, sku: product.sku, description: product.description || '',
      category: product.category, unitPrice: product.unitPrice, reorderLevel: product.reorderLevel,
      reorderQuantity: product.reorderQuantity, currentQuantity: product.currentQuantity,
      unit: product.unit, location: product.location || '', soldByWeight: product.soldByWeight || false,
      supplierId: product.supplierId?._id || product.supplierId || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (formData) => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        unitPrice: Number(formData.unitPrice),
        reorderLevel: Number(formData.reorderLevel),
        reorderQuantity: Number(formData.reorderQuantity),
        currentQuantity: Number(formData.currentQuantity),
        soldByWeight: formData.soldByWeight === true || formData.soldByWeight === 'true',
        supplierId: formData.supplierId || undefined,
      };

      if (editingProduct) {
        await api.patch(`/products/${editingProduct._id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/products', payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Are you sure you want to deactivate "${name}"?`)) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deactivated');
      fetchData();
    } catch {
      toast.error('Failed to delete product');
    }
  };

  const getStatusBadge = (p) => {
    if (p.currentQuantity === 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (p.currentQuantity <= p.reorderLevel) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  const columns = useMemo(() => [
    { accessorKey: 'name', header: 'Product Name', cell: ({ row }) => <span className="font-medium text-slate-900 dark:text-white">{row.original.name}</span> },
    { accessorKey: 'sku', header: 'Product Code' },
    { id: 'supplier', header: 'Supplier Name', cell: ({ row }) => row.original.supplierId?.companyName || <span className="text-slate-400">-</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'unitPrice', header: 'Each Price', cell: ({ row }) => `Rs ${row.original.unitPrice?.toLocaleString()}` },
    { id: 'status', header: 'Status', cell: ({ row }) => getStatusBadge(row.original) },
    { id: 'actions', header: 'Actions', cell: ({ row }) => (
      <div className="flex items-center gap-1">
        <button onClick={() => openEdit(row.original)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition">
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={() => handleDelete(row.original._id, row.original.name)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    )},
  ], []);

  const inputClass = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Products">
        <PageHeader title="Product Management" description="Manage all products in the inventory"
          action={
            <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25">
              <Plus className="w-4 h-4" /> Add Product
            </button>
          }
        />

        <div className="mb-4 flex flex-col sm:flex-row gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
            <option value="">All Statuses</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
        </div>

        <DataTable data={data.products} columns={columns} total={data.total} page={page} limit={limit}
          onPageChange={setPage} isLoading={loading} emptyTitle="No products yet" emptyDescription="Click 'Add Product' to create your first product" />

        {/* Create/Edit Modal */}
        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingProduct ? 'Edit Product' : 'Add Product'} size="lg">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name *</label>
                <input {...register('name', { required: 'Required' })} placeholder="Product name" className={inputClass} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SKU *</label>
                <input {...register('sku', { required: 'Required' })} placeholder="SKU-001" className={inputClass} disabled={!!editingProduct} />
                {errors.sku && <p className="text-red-500 text-xs mt-1">{errors.sku.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category *</label>
                <input {...register('category', { required: 'Required' })} placeholder="e.g. IT, Office, Supplies" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit</label>
                <input {...register('unit')} placeholder="pieces" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Each Price (Rs) *</label>
                <input type="number" min="0" {...register('unitPrice', { required: 'Required' })} placeholder="0" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Current Quantity</label>
                <input type="number" min="0" {...register('currentQuantity')} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reorder Level *</label>
                <input type="number" min="0" {...register('reorderLevel', { required: 'Required' })} placeholder="5" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reorder Quantity</label>
                <input type="number" min="1" {...register('reorderQuantity')} placeholder="50" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Supplier</label>
              <select {...register('supplierId')} className={inputClass}>
                <option value="">No supplier linked</option>
                {suppliers.filter((s) => s.status === 'active').map((s) => (
                  <option key={s._id} value={s._id}>{s.companyName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Location</label>
              <input {...register('location')} placeholder="Warehouse A - Shelf 3" className={inputClass} />
            </div>
            <div className="flex items-center gap-2 py-1">
              <input type="checkbox" {...register('soldByWeight')} id="soldByWeight" className="rounded" />
              <label htmlFor="soldByWeight" className="text-sm text-slate-700 dark:text-slate-300">Sold by weight (for loose items like rice, vegetables, fruits)</label>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
              <textarea {...register('description')} rows={2} placeholder="Product description..." className={inputClass + ' resize-none'} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">
                {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
              </button>
              <button type="button" onClick={() => setModalOpen(false)}
                className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
