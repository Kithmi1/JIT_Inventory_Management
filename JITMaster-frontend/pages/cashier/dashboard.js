import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import dayjs from 'dayjs';
import { ShoppingCart, DollarSign, Receipt, RotateCcw, ArrowRight } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function CashierDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/sales/stats')
      .then((res) => setStats(res.data?.data || res.data))
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  const today = stats?.today || {};
  const cards = [
    { icon: DollarSign, label: "Today's Revenue", value: `Rs ${(today.totalRevenue || 0).toLocaleString()}`, color: 'bg-green-100 dark:bg-green-900/30 text-green-600' },
    { icon: Receipt, label: 'Sales Count', value: today.salesCount || 0, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' },
    { icon: ShoppingCart, label: 'Items Sold', value: today.itemsSold || 0, color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' },
    { icon: RotateCcw, label: 'Returns Today', value: stats?.todayReturns || 0, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' },
  ];

  return (
    <ProtectedRoute allowedRoles={['cashier', 'admin']}>
      <Layout title="Cashier Dashboard">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div><h1 className="text-2xl font-bold text-slate-900 dark:text-white">Cashier Dashboard</h1><p className="text-sm text-slate-500">Today's overview</p></div>
            <Link href="/cashier/pos" className="flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition shadow-lg shadow-blue-600/25">
              <ShoppingCart className="w-5 h-5" /> Open POS <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${c.color}`}><Icon className="w-5 h-5" /></div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{loading ? '...' : c.value}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{c.label}</p>
                </div>
              );
            })}
          </div>

          {/* Payment Breakdown */}
          {stats?.paymentBreakdown?.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Payment Breakdown (Today)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {stats.paymentBreakdown.map((p) => (
                  <div key={p._id} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                    <p className="text-sm text-slate-500 capitalize">{p._id}</p>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">Rs {p.total?.toLocaleString()}</p>
                    <p className="text-xs text-slate-400">{p.count} transactions</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Sales */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">Recent Sales</h3>
              <Link href="/cashier/sales" className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-slate-100 dark:border-slate-700">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Invoice</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Time</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Items</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Payment</th>
                </tr></thead>
                <tbody>
                  {loading ? [...Array(3)].map((_, i) => <tr key={i}><td colSpan={5} className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" /></td></tr>) :
                  (stats?.recentSales || []).length === 0 ? <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">No sales yet</td></tr> :
                  (stats?.recentSales || []).map((s) => (
                    <tr key={s._id} className="border-b border-slate-50 dark:border-slate-700/50">
                      <td className="px-6 py-3 text-sm font-mono font-medium text-slate-900 dark:text-white">{s.invoiceNumber}</td>
                      <td className="px-6 py-3 text-sm text-slate-500">{dayjs(s.createdAt).format('HH:mm')}</td>
                      <td className="px-6 py-3 text-sm">{s.items?.length}</td>
                      <td className="px-6 py-3 text-sm font-semibold">Rs {s.grandTotal?.toLocaleString()}</td>
                      <td className="px-6 py-3"><Badge variant="info">{s.payments?.[0]?.method}</Badge></td>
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
