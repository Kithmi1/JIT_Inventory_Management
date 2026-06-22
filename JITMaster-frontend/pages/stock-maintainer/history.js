import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Search, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function StockHistory() {
  const [data, setData] = useState({ transactions: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const limit = 10;

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      if (typeFilter) params.set('type', typeFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const res = await api.get(`/stock/transactions?${params}`);
      setData(res.data?.data || res.data);
    } catch {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, typeFilter, startDate, endDate]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchData(); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const columns = useMemo(() => [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => dayjs(row.original.date).format('DD/MM/YYYY') },
    { id: 'product', header: 'Product', cell: ({ row }) => (
      <div>
        <p className="font-medium text-slate-900 dark:text-white">{row.original.product?.name}</p>
        <p className="text-xs text-slate-400">{row.original.product?.category}</p>
      </div>
    )},
    { accessorKey: 'type', header: 'Type', cell: ({ row }) => (
      <Badge variant={row.original.type === 'stock-in' ? 'success' : 'danger'}>
        <span className="flex items-center gap-1">
          {row.original.type === 'stock-in' ? <ArrowDownToLine className="w-3 h-3" /> : <ArrowUpFromLine className="w-3 h-3" />}
          {row.original.type === 'stock-in' ? 'Stock In' : 'Stock Out'}
        </span>
      </Badge>
    )},
    { accessorKey: 'quantity', header: 'Qty', cell: ({ row }) => (
      <span className={`font-semibold ${row.original.type === 'stock-in' ? 'text-green-600' : 'text-red-600'}`}>
        {row.original.type === 'stock-in' ? '+' : '-'}{row.original.quantity}
      </span>
    )},
    { id: 'stockChange', header: 'Stock Change', cell: ({ row }) => (
      <span className="text-xs text-slate-500 dark:text-slate-400">{row.original.previousQuantity} → {row.original.newQuantity}</span>
    )},
    { accessorKey: 'referenceNumber', header: 'Reference' },
    { id: 'performedBy', header: 'By', cell: ({ row }) => (
      <span className="text-sm">{row.original.user?.firstName} {row.original.user?.lastName}</span>
    )},
    { accessorKey: 'remarks', header: 'Remarks', cell: ({ row }) => (
      <span className="text-xs text-slate-400 truncate max-w-[150px] block">{row.original.remarks || '-'}</span>
    )},
  ], []);

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="History">
        <PageHeader title="Stock History" description="View all stock transactions" />

        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by product or reference..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
          </div>
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Types</option>
            <option value="stock-in">Stock In</option>
            <option value="stock-out">Stock Out</option>
          </select>
          <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <DataTable
          data={data.transactions}
          columns={columns}
          total={data.total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          isLoading={loading}
          emptyTitle="No transactions found"
          emptyDescription="Record stock in or stock out to see transactions here"
        />
      </Layout>
    </ProtectedRoute>
  );
}
