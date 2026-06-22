import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { PackageCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function Restocking() {
  const [lowStock, setLowStock] = useState([]);
  const [outOfStock, setOutOfStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [lowRes, outRes] = await Promise.all([
          api.get('/products/low-stock'),
          api.get('/products/out-of-stock'),
        ]);
        setLowStock(lowRes.data?.data || lowRes.data || []);
        setOutOfStock(outRes.data?.data || outRes.data || []);
      } catch { toast.error('Failed to load'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <ProtectedRoute allowedRoles={['purchasing-officer']}>
      <Layout title="Restocking">
        <PageHeader title="Restocking Center" description="Products that need restocking"
          action={<Link href="/purchasing-officer/purchase-orders" className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition">Create Order <ArrowRight className="w-4 h-4" /></Link>} />

        <div className="space-y-6">
          {/* Out of Stock */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-red-200 dark:border-red-900/50">
            <div className="px-6 py-4 border-b border-red-100 dark:border-red-900/30 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="font-semibold text-red-600">Out of Stock ({outOfStock.length})</h3>
            </div>
            <div className="p-4">
              {loading ? <div className="animate-pulse h-20 bg-slate-100 dark:bg-slate-700 rounded-lg" /> :
              outOfStock.length === 0 ? <p className="text-sm text-slate-400 text-center py-4">No out of stock items</p> :
              <div className="space-y-2">
                {outOfStock.map((p) => (
                  <div key={p._id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/10 rounded-xl">
                    <div><p className="font-medium text-slate-900 dark:text-white text-sm">{p.name}</p><p className="text-xs text-slate-400">{p.sku} | {p.category}</p></div>
                    <Badge variant="danger">0 units</Badge>
                  </div>
                ))}
              </div>}
            </div>
          </div>

          {/* Low Stock */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-amber-200 dark:border-amber-900/50">
            <div className="px-6 py-4 border-b border-amber-100 dark:border-amber-900/30 flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-amber-600" />
              <h3 className="font-semibold text-amber-600">Low Stock ({lowStock.length})</h3>
            </div>
            <div className="p-4">
              {loading ? <div className="animate-pulse h-20 bg-slate-100 dark:bg-slate-700 rounded-lg" /> :
              lowStock.length === 0 ? <p className="text-sm text-slate-400 text-center py-4">All products above reorder levels</p> :
              <div className="space-y-2">
                {lowStock.map((p) => (
                  <div key={p._id} className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl">
                    <div><p className="font-medium text-slate-900 dark:text-white text-sm">{p.name}</p><p className="text-xs text-slate-400">{p.sku} | Reorder at: {p.reorderLevel}</p></div>
                    <Badge variant="warning">{p.currentQuantity} units</Badge>
                  </div>
                ))}
              </div>}
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
