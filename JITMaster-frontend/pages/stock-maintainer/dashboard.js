import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import { Package, AlertTriangle, XCircle, DollarSign, ArrowDownToLine, ArrowUpFromLine, ClipboardList, History } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';
import dayjs from 'dayjs';

export default function Dashboard() {
  const [summary, setSummary] = useState({});
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sumRes, txRes] = await Promise.all([
          api.get('/products/summary'),
          api.get('/stock/transactions?limit=5'),
        ]);
        setSummary(sumRes.data?.data || sumRes.data || {});
        const txData = txRes.data?.data || txRes.data;
        setRecentTx(txData.transactions || []);
      } catch {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = [
    { icon: Package, label: 'Total Products', value: summary.totalProducts || 0, color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' },
    { icon: AlertTriangle, label: 'Low Stock', value: summary.lowStockCount || 0, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600' },
    { icon: XCircle, label: 'Out of Stock', value: summary.outOfStockCount || 0, color: 'bg-red-100 dark:bg-red-900/30 text-red-600' },
    { icon: DollarSign, label: 'Inventory Value', value: `Rs ${(summary.totalValue || 0).toLocaleString()}`, color: 'bg-green-100 dark:bg-green-900/30 text-green-600' },
  ];

  const quickActions = [
    { label: 'Stock In', href: '/stock-maintainer/stock-in', icon: ArrowDownToLine, color: 'bg-green-600 hover:bg-green-700' },
    { label: 'Stock Out', href: '/stock-maintainer/stock-out', icon: ArrowUpFromLine, color: 'bg-red-600 hover:bg-red-700' },
    { label: 'Inventory', href: '/stock-maintainer/inventory', icon: ClipboardList, color: 'bg-blue-600 hover:bg-blue-700' },
    { label: 'History', href: '/stock-maintainer/history', icon: History, color: 'bg-purple-600 hover:bg-purple-700' },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="Dashboard">
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {quickActions.map((a) => {
              const Icon = a.icon;
              return (
                <Link key={a.label} href={a.href}
                  className={`${a.color} text-white rounded-xl p-4 flex items-center gap-3 transition shadow-lg`}>
                  <Icon className="w-5 h-5" />
                  <span className="font-medium text-sm">{a.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Recent Transactions */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 dark:text-white">Recent Transactions</h3>
              <Link href="/stock-maintainer/history" className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Product</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Qty</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <tr key={i} className="border-b border-slate-50 dark:border-slate-700/50">
                        <td colSpan={5} className="px-6 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-700 rounded animate-pulse" /></td>
                      </tr>
                    ))
                  ) : recentTx.length === 0 ? (
                    <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">No transactions yet</td></tr>
                  ) : (
                    recentTx.map((tx) => (
                      <tr key={tx._id} className="border-b border-slate-50 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-6 py-3 text-sm text-slate-600 dark:text-slate-300">{dayjs(tx.date).format('DD/MM/YYYY')}</td>
                        <td className="px-6 py-3 text-sm font-medium text-slate-900 dark:text-white">{tx.product?.name}</td>
                        <td className="px-6 py-3"><Badge variant={tx.type === 'stock-in' ? 'success' : 'danger'}>{tx.type === 'stock-in' ? 'Stock In' : 'Stock Out'}</Badge></td>
                        <td className="px-6 py-3 text-sm font-semibold">{tx.type === 'stock-in' ? '+' : '-'}{tx.quantity}</td>
                        <td className="px-6 py-3 text-sm text-slate-500">{tx.referenceNumber}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
