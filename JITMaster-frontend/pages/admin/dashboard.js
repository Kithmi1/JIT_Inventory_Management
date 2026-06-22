import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import dayjs from 'dayjs';
import { Package, Users, Truck, DollarSign, AlertTriangle, XCircle, FileText, ShoppingCart, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Badge from '../../components/common/Badge';
import TransactionChart from '../../components/charts/TransactionChart';
import CategoryPieChart from '../../components/charts/CategoryPieChart';
import api from '../../lib/api';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/admin')
      .then((res) => setData(res.data?.data || res.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  const p = data?.products || {};
  const stats = [
    { icon: Package, label: 'Total Products', value: p.totalProducts || 0, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' },
    { icon: AlertTriangle, label: 'Low Stock', value: p.lowStock || 0, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' },
    { icon: XCircle, label: 'Out of Stock', value: p.outOfStock || 0, color: 'bg-red-100 dark:bg-red-900/30 text-red-600' },
    { icon: DollarSign, label: 'Inventory Value', value: `Rs ${(p.totalValue || 0).toLocaleString()}`, color: 'bg-green-100 dark:bg-green-900/30 text-green-600' },
    { icon: Users, label: 'Users', value: data?.userCount || 0, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' },
    { icon: Truck, label: 'Suppliers', value: data?.supplierCount || 0, color: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600' },
    { icon: FileText, label: 'Pending Requests', value: data?.purchaseRequests?.pending || 0, color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600' },
    { icon: ShoppingCart, label: 'Active Orders', value: (data?.purchaseOrders?.draft?.count || 0) + (data?.purchaseOrders?.sent?.count || 0) + (data?.purchaseOrders?.confirmed?.count || 0), color: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600' },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Admin Dashboard">
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${s.color}`}><Icon className="w-4.5 h-4.5" /></div>
                  <p className="text-xl font-bold text-slate-900 dark:text-white">{loading ? '...' : s.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
                </div>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Monthly Transactions</h3>
              {data?.monthlyTransactions?.length > 0 ? (
                <TransactionChart data={data.monthlyTransactions} />
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-400">No transaction data yet</div>
              )}
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Products by Category</h3>
              {data?.categoryBreakdown?.length > 0 ? (
                <CategoryPieChart data={data.categoryBreakdown} />
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-400">No category data yet</div>
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="font-semibold text-slate-900 dark:text-white">Recent Transactions</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Qty</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Ref</th>
                </tr></thead>
                <tbody>
                  {loading ? [...Array(3)].map((_, i) => (
                    <tr key={i}><td colSpan={5} className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" /></td></tr>
                  )) : (data?.recentTransactions || []).map((tx, i) => (
                    <tr key={i} className="border-b border-slate-50 dark:border-slate-700/50">
                      <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{dayjs(tx.date).format('DD/MM/YYYY')}</td>
                      <td className="px-6 py-3 text-sm font-medium text-slate-900 dark:text-white">{tx.product?.name}</td>
                      <td className="px-6 py-3"><Badge variant={tx.type === 'stock-in' ? 'success' : 'danger'}>
                        <span className="flex items-center gap-1">{tx.type === 'stock-in' ? <ArrowDownToLine className="w-3 h-3" /> : <ArrowUpFromLine className="w-3 h-3" />}{tx.type === 'stock-in' ? 'In' : 'Out'}</span>
                      </Badge></td>
                      <td className="px-6 py-3 text-sm font-semibold">{tx.type === 'stock-in' ? '+' : '-'}{tx.quantity}</td>
                      <td className="px-6 py-3 text-sm text-slate-500">{tx.referenceNumber}</td>
                    </tr>
                  ))}
                  {!loading && (!data?.recentTransactions?.length) && <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">No transactions yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
