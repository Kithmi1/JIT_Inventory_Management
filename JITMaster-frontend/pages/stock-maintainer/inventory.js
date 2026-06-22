import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Download, Package, AlertTriangle, XCircle } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function Inventory() {
  const [data, setData] = useState({ products: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({});
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      if (category) params.set('category', category);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/products?${params}`);
      setData(res.data?.data || res.data);
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, category, statusFilter]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchData(); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    api.get('/products/categories').then((r) => setCategories((r.data?.data || r.data) || [])).catch(() => {});
    api.get('/products/summary').then((r) => setSummary(r.data?.data || r.data || {})).catch(() => {});
  }, []);

  const getStatusBadge = (product) => {
    if (product.currentQuantity === 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (product.currentQuantity <= product.reorderLevel) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  const columns = useMemo(() => [
    { accessorKey: 'name', header: 'Product', cell: ({ row }) => (
      <div>
        <p className="font-medium text-slate-900 dark:text-white">{row.original.name}</p>
        <p className="text-xs text-slate-400">{row.original.sku}</p>
      </div>
    )},
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'currentQuantity', header: 'Quantity', cell: ({ row }) => (
      <span className="font-semibold">{row.original.currentQuantity} <span className="text-xs font-normal text-slate-400">{row.original.unit}</span></span>
    )},
    { accessorKey: 'reorderLevel', header: 'Reorder Level' },
    { accessorKey: 'unitPrice', header: 'Unit Price', cell: ({ row }) => `Rs ${row.original.unitPrice?.toLocaleString()}` },
    { id: 'value', header: 'Value', cell: ({ row }) => `Rs ${(row.original.currentQuantity * row.original.unitPrice)?.toLocaleString()}` },
    { id: 'status', header: 'Status', cell: ({ row }) => getStatusBadge(row.original) },
  ], []);

  const stats = [
    { icon: Package, label: 'Total Products', value: summary.totalProducts || 0, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
    { icon: AlertTriangle, label: 'Low Stock', value: summary.lowStockCount || 0, color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30' },
    { icon: XCircle, label: 'Out of Stock', value: summary.outOfStockCount || 0, color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="Inventory">
        <PageHeader title="Current Inventory" description="Real-time stock levels for all products" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}><Icon className="w-5 h-5" /></div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
          </div>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
        </div>

        <DataTable
          data={data.products}
          columns={columns}
          total={data.total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          isLoading={loading}
          emptyTitle="No products found"
          emptyDescription="Add products from the Admin panel to see them here"
        />
      </Layout>
    </ProtectedRoute>
  );
}
