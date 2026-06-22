import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function SupplierInventoryStatus() {
  const [data, setData] = useState({ products: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      const res = await api.get(`/products?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => { const t = setTimeout(() => { setPage(1); fetchData(); }, 300); return () => clearTimeout(t); }, [search]);

  const columns = useMemo(() => [
    { accessorKey: 'name', header: 'Product', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.name}</p><p className="text-xs text-slate-400">{row.original.sku}</p></div> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'currentQuantity', header: 'Stock', cell: ({ row }) => <span className="font-semibold">{row.original.currentQuantity} {row.original.unit}</span> },
    { accessorKey: 'reorderLevel', header: 'Reorder Level' },
    { id: 'status', header: 'Status',
      accessorFn: (row) => {
        if (row.currentQuantity === 0) return 0;
        if (row.currentQuantity <= row.reorderLevel) return 1;
        return 2;
      },
      cell: ({ row }) => {
        if (row.original.currentQuantity === 0) return <Badge variant="danger">Out of Stock</Badge>;
        if (row.original.currentQuantity <= row.original.reorderLevel) return <Badge variant="warning">Low Stock</Badge>;
        return <Badge variant="success">In Stock</Badge>;
      },
    },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['supplier']}>
      <Layout title="Inventory Status">
        <PageHeader title="Inventory Status" description="View current stock levels (read-only)" />
        <div className="mb-4"><div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition" /></div></div>
        <DataTable data={data.products} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No products" />
      </Layout>
    </ProtectedRoute>
  );
}
