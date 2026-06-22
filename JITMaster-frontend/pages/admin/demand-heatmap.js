import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import api from '../../lib/api';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

export default function DemandHeatmap() {
  const [byDay, setByDay] = useState([]);
  const [byProduct, setByProduct] = useState([]);
  const [byCategory, setByCategory] = useState([]);
  const [grid, setGrid] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dayRes, prodRes, catRes, gridRes] = await Promise.all([
          api.get('/demand-heatmap/by-day'),
          api.get('/demand-heatmap/by-product?limit=10'),
          api.get('/demand-heatmap/by-category'),
          api.get('/demand-heatmap/grid'),
        ]);
        setByDay((dayRes.data?.data || dayRes.data || []).map((d) => ({ name: DAYS[d._id] || d._id, quantity: d.totalQuantity })));
        setByProduct((prodRes.data?.data || prodRes.data || []).map((d) => ({ name: d.product?.name, quantity: d.totalQuantity })));
        setByCategory((catRes.data?.data || catRes.data || []).map((d) => ({ name: d._id, value: d.totalQuantity })));

        const gridData = gridRes.data?.data || gridRes.data || [];
        const heatGrid = Array.from({ length: 7 }, (_, day) =>
          Array.from({ length: 24 }, (_, hour) => {
            const cell = gridData.find((g) => g._id.day === day && g._id.hour === hour);
            return cell ? cell.totalQuantity : 0;
          })
        );
        setGrid(heatGrid);
      } catch { toast.error('Failed to load demand data'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const maxVal = Math.max(...grid.flat(), 1);
  const getColor = (val) => {
    if (val === 0) return 'bg-slate-100 dark:bg-slate-700';
    const intensity = Math.min(val / maxVal, 1);
    if (intensity < 0.25) return 'bg-blue-100 dark:bg-blue-900/30';
    if (intensity < 0.5) return 'bg-blue-300 dark:bg-blue-700';
    if (intensity < 0.75) return 'bg-blue-500 dark:bg-blue-500';
    return 'bg-blue-700 dark:bg-blue-400';
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Demand Heatmap">
        <PageHeader title="Customer Demand Heatmap" description="Analyze product demand patterns" />
        {loading ? <div className="text-center py-20 text-slate-400">Loading demand data...</div> : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Day */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Demand by Day of Week</h3>
              {byDay.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={byDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ borderRadius: '12px' }} />
                    <Bar dataKey="quantity" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-slate-400 text-center py-10">No demand data yet. Record stock-out transactions to see patterns.</p>}
            </div>

            {/* By Category */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Demand by Category</h3>
              {byCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={byCategory} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-slate-400 text-center py-10">No data yet</p>}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Top 10 Products by Demand</h3>
            {byProduct.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byProduct} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} /><YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '12px' }} />
                  <Bar dataKey="quantity" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-slate-400 text-center py-10">No data yet</p>}
          </div>

          {/* Heatmap Grid */}
          {grid.length > 0 && grid.flat().some((v) => v > 0) && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Activity Heatmap (Day x Hour)</h3>
            <div className="overflow-x-auto">
              <div className="min-w-[600px]">
                <div className="flex gap-1 mb-1 ml-12">
                  {Array.from({ length: 24 }, (_, h) => <div key={h} className="w-6 text-center text-[10px] text-slate-400">{h}</div>)}
                </div>
                {grid.map((row, dayIdx) => (
                  <div key={dayIdx} className="flex items-center gap-1 mb-1">
                    <span className="w-10 text-xs text-slate-500 text-right pr-1">{DAYS[dayIdx]}</span>
                    {row.map((val, h) => (
                      <div key={h} className={`w-6 h-6 rounded-sm ${getColor(val)}`} title={`${DAYS[dayIdx]} ${h}:00 - ${val} units`} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}
        </div>
        )}
      </Layout>
    </ProtectedRoute>
  );
}
