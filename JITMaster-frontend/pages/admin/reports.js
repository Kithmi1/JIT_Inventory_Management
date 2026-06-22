import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Truck, Star } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function AdminReports() {
  const [fastSlow, setFastSlow] = useState(null);
  const [valuation, setValuation] = useState([]);
  const [supplierPerf, setSupplierPerf] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('fast-slow');

  useEffect(() => {
    const load = async () => {
      try {
        const [fsRes, valRes, spRes] = await Promise.all([
          api.get('/reports/fast-slow-moving'),
          api.get('/reports/stock-valuation'),
          api.get('/reports/supplier-performance'),
        ]);
        setFastSlow(fsRes.data?.data || fsRes.data);
        setValuation(valRes.data?.data || valRes.data || []);
        setSupplierPerf(spRes.data?.data || spRes.data || []);
      } catch { toast.error('Failed to load reports'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const tabs = [
    { key: 'fast-slow', label: 'Fast/Slow Moving', icon: TrendingUp },
    { key: 'valuation', label: 'Stock Valuation', icon: DollarSign },
    { key: 'supplier', label: 'Supplier Performance', icon: Truck },
  ];

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Reports">
        <PageHeader title="Reports & Analytics" description="Inventory performance insights" />

        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${tab === t.key ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {loading ? <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-20 text-center text-slate-400">Loading reports...</div> : (
        <>
          {tab === 'fast-slow' && fastSlow && (
            <div className="space-y-6">
              <p className="text-sm text-slate-500">{fastSlow.period}</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white mb-4"><TrendingUp className="w-5 h-5 text-green-600" /> Fast Moving Products</h3>
                  <div className="space-y-3">
                    {(fastSlow.fastMoving || []).map((item, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/50">
                        <div><p className="font-medium text-slate-900 dark:text-white text-sm">{item.product?.name}</p><p className="text-xs text-slate-400">{item.product?.category}</p></div>
                        <div className="text-right"><p className="font-semibold text-green-600">{item.totalOut} units</p><p className="text-xs text-slate-400">{item.txCount} transactions</p></div>
                      </div>
                    ))}
                    {(!fastSlow.fastMoving?.length) && <p className="text-slate-400 text-center py-4">No data</p>}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white mb-4"><TrendingDown className="w-5 h-5 text-red-600" /> Slow Moving Products</h3>
                  <div className="space-y-3">
                    {(fastSlow.slowMoving || []).map((item, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-700/50">
                        <div><p className="font-medium text-slate-900 dark:text-white text-sm">{item.product?.name}</p><p className="text-xs text-slate-400">{item.product?.category} | Stock: {item.product?.currentQuantity}</p></div>
                        <div className="text-right"><p className="font-semibold text-red-600">{item.totalOut} units</p></div>
                      </div>
                    ))}
                    {(!fastSlow.slowMoving?.length) && <p className="text-slate-400 text-center py-4">No data</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'valuation' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Stock Valuation by Category</h3>
              {valuation.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={valuation.map((v) => ({ name: v._id, value: v.totalValue, qty: v.totalQuantity }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px' }} formatter={(v) => `Rs ${v.toLocaleString()}`} />
                      <Bar dataKey="value" name="Value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                    {valuation.map((v) => (
                      <div key={v._id} className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-center">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{v._id}</p>
                        <p className="text-lg font-bold text-purple-600">Rs {v.totalValue?.toLocaleString()}</p>
                        <p className="text-xs text-slate-400">{v.productCount} products, {v.totalQuantity} units</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="text-slate-400 text-center py-10">No data</p>}
            </div>
          )}

          {tab === 'supplier' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Supplier</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Orders</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Delivered</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">On-Time Rate</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Total Value</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Rating</th>
                </tr></thead>
                <tbody>
                  {supplierPerf.length === 0 ? <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-400">No supplier data</td></tr> :
                  supplierPerf.map((s) => (
                    <tr key={s.supplier._id} className="border-b border-slate-100 dark:border-slate-700/50">
                      <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">{s.supplier.companyName}</td>
                      <td className="px-6 py-3 text-sm">{s.totalOrders}</td>
                      <td className="px-6 py-3 text-sm">{s.totalDelivered}</td>
                      <td className="px-6 py-3"><Badge variant={s.onTimeRate >= 80 ? 'success' : s.onTimeRate >= 50 ? 'warning' : 'danger'}>{s.onTimeRate}%</Badge></td>
                      <td className="px-6 py-3 text-sm font-medium">Rs {s.totalValue?.toLocaleString()}</td>
                      <td className="px-6 py-3">{s.supplier.rating ? <span className="flex items-center gap-1 text-sm"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />{s.supplier.rating}/5</span> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
