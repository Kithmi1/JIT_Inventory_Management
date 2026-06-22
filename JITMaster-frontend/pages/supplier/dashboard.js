import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Package, ShoppingCart, TrendingUp, Bell } from 'lucide-react';
import dayjs from 'dayjs';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

const statusColors = { draft: 'default', sent: 'info', confirmed: 'info', shipped: 'purple', delivered: 'success', cancelled: 'danger' };

export default function SupplierDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/purchase-orders?limit=10')
      .then((res) => setOrders((res.data?.data || res.data)?.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const delivered = orders.filter((o) => o.status === 'delivered').length;
  const active = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;

  const stats = [
    { icon: ShoppingCart, label: 'Total Orders', value: orders.length, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' },
    { icon: TrendingUp, label: 'Active Orders', value: active, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' },
    { icon: Package, label: 'Delivered', value: delivered, color: 'bg-green-100 dark:bg-green-900/30 text-green-600' },
  ];

  return (
    <ProtectedRoute allowedRoles={['supplier']}>
      <Layout title="Supplier Dashboard">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}><Icon className="w-5 h-5" /></div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{loading ? '...' : s.value}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="font-semibold text-slate-900 dark:text-white">Recent Orders</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Order #</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Items</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Date</th>
                </tr></thead>
                <tbody>
                  {loading ? [...Array(3)].map((_, i) => <tr key={i}><td colSpan={5} className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" /></td></tr>) :
                  orders.length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">No orders yet</td></tr> :
                  orders.map((o) => (
                    <tr key={o._id} className="border-b border-slate-50 dark:border-slate-700/50">
                      <td className="px-6 py-3 text-sm font-mono font-medium text-slate-900 dark:text-white">{o.orderNumber}</td>
                      <td className="px-6 py-3 text-sm">{o.items?.length || 0}</td>
                      <td className="px-6 py-3 text-sm font-medium">Rs {o.totalAmount?.toLocaleString()}</td>
                      <td className="px-6 py-3"><Badge variant={statusColors[o.status]}>{o.status}</Badge></td>
                      <td className="px-6 py-3 text-sm text-slate-500">{dayjs(o.createdAt).format('DD/MM/YYYY')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
