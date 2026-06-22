import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

const statusColors = { draft: 'default', sent: 'info', confirmed: 'info', shipped: 'purple', delivered: 'success', cancelled: 'danger' };

export default function SupplierOrders() {
  const [data, setData] = useState({ orders: [], total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 10;

  useEffect(() => {
    setLoading(true);
    api.get(`/purchase-orders?page=${page}&limit=${limit}`)
      .then((res) => setData(res.data?.data || res.data))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, [page]);

  const columns = useMemo(() => [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.orderNumber}</span> },
    { id: 'items', header: 'Items', cell: ({ row }) => row.original.items?.length || 0 },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => `Rs ${row.original.totalAmount?.toLocaleString()}` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={statusColors[row.original.status]}>{row.original.status}</Badge> },
    { id: 'expected', header: 'Expected', cell: ({ row }) => row.original.expectedDeliveryDate ? dayjs(row.original.expectedDeliveryDate).format('DD/MM/YYYY') : '-' },
    { id: 'date', header: 'Created', cell: ({ row }) => dayjs(row.original.createdAt).format('DD/MM/YYYY') },
  ], []);

  return (
    <ProtectedRoute allowedRoles={['supplier']}>
      <Layout title="Purchase Orders">
        <PageHeader title="Purchase Orders" description="Orders placed with your company" />
        <DataTable data={data.orders} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No orders yet" />
      </Layout>
    </ProtectedRoute>
  );
}
