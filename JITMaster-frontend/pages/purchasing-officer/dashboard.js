import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import { ShoppingCart, FileText, Truck, PackageCheck } from 'lucide-react';

export default function PurchasingDashboard() {
  const stats = [
    { icon: FileText, label: 'Pending Requests', value: '0', color: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600' },
    { icon: ShoppingCart, label: 'Active Orders', value: '0', color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' },
    { icon: Truck, label: 'Suppliers', value: '0', color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' },
    { icon: PackageCheck, label: 'Delivered', value: '0', color: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600' },
  ];

  return (
    <ProtectedRoute allowedRoles={['purchasing-officer']}>
      <Layout title="Purchasing Dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{s.label}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-6 bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 text-center">
          <p className="text-slate-400 dark:text-slate-500">Purchasing Officer dashboard will be built in Sprint 3</p>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
