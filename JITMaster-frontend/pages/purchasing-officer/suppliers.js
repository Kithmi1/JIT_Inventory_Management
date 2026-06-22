import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Star } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function POSuppliers() {
  const [data, setData] = useState({ suppliers: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      const res = await api.get(`/suppliers?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => { const t = setTimeout(() => { setPage(1); fetchData(); }, 300); return () => clearTimeout(t); }, [search]);

  const columns = useMemo(() => [
    { accessorKey: 'companyName', header: 'Company', cell: ({ row }) => <div><p className="font-medium text-slate-900 dark:text-white">{row.original.companyName}</p><p className="text-xs text-slate-400">{row.original.email}</p></div> },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { accessorKey: 'phone', header: 'Phone' },
    { accessorKey: 'leadTimeDays', header: 'Lead Time', cell: ({ row }) => `${row.original.leadTimeDays || '-'} days` },
    { accessorKey: 'rating', header: 'Rating', cell: ({ row }) => row.original.rating ? <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />{row.original.rating}/5</span> : '-' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.status === 'active' ? 'success' : 'default'}>{row.original.status}</Badge> },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin', 'purchasing-officer']}>
      <Layout title="Suppliers">
        <PageHeader title="Suppliers" description="View and manage supplier information" />
        <div className="mb-4"><div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search suppliers..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition" /></div></div>
        <DataTable data={data.suppliers} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No suppliers" />
      </Layout>
    </ProtectedRoute>
  );
}
