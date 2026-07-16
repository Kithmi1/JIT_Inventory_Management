import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function ReorderProducts() {
  const [data, setData] = useState({ products: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const res = await api.get(`/products?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => { const t = setTimeout(() => { setPage(1); fetchData(); }, 300); return () => clearTimeout(t); }, [search]);
  useEffect(() => { setPage(1); fetchData(); }, [status]);

  const getStatusBadge = (p) => {
    if (p.currentQuantity === 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (p.currentQuantity <= p.reorderLevel) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">In Stock</Badge>;
  };

  const columns = useMemo(() => [
    { id: 'product', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.name}</p><p className="text-xs text-slate-400">{row.original.sku}</p></div> },
    { accessorKey: 'currentQuantity', header: 'Current Stock' },
    { accessorKey: 'reorderLevel', header: 'Reorder Level' },
    { id: 'status', header: 'Status', cell: ({ row }) => getStatusBadge(row.original) },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Reorder Products">
        <PageHeader title="Reorder Products" description="All products with their current stock and reorder levels" />
        <div className="mb-4 flex flex-col sm:flex-row gap-3">
          <div className="relative max-w-md flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition" /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
            <option value="">All Statuses</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
        </div>
        <DataTable data={data.products} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No products" />
      </Layout>
    </ProtectedRoute>
  );
}
