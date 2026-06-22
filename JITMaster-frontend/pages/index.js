import Head from 'next/head';
import Link from 'next/link';
import {
  Package,
  BarChart3,
  Bell,
  Shield,
  Truck,
  Zap,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const features = [
  { icon: Package, title: 'Real-time Tracking', desc: 'Monitor stock levels instantly with automated stock-in and stock-out transactions.' },
  { icon: Zap, title: 'JIT Reorder System', desc: 'Smart reorder suggestions when stock reaches predefined thresholds.' },
  { icon: Bell, title: 'Low Stock Alerts', desc: 'Instant notifications for critical stock shortages and reorder needs.' },
  { icon: Truck, title: 'Supplier Management', desc: 'Coordinate with suppliers and manage the full purchasing workflow.' },
  { icon: BarChart3, title: 'Analytics & Reports', desc: 'Insightful dashboards with fast/slow moving products and demand heatmaps.' },
  { icon: Shield, title: 'Role-Based Access', desc: 'Secure access control for Admin, Stock Maintainer, Purchasing Officer, and Supplier roles.' },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <Head><title>JITMaster - Smart Inventory Management</title></Head>
      {/* Navbar */}
      <nav className="border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              JITMaster
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition shadow-lg shadow-blue-600/25"
            >
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-20 md:py-32 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-sm font-medium px-4 py-2 rounded-full mb-6">
          <Zap className="w-4 h-4" />
          Smart Inventory with Just-In-Time Approach
        </div>
        <h1 className="text-4xl md:text-6xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
          Manage Your Inventory
          <br />
          <span className="text-blue-600">Smarter & Faster</span>
        </h1>
        <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10">
          A centralized platform for real-time stock tracking, automated
          reorder suggestions, and streamlined purchasing workflows for small
          and medium-scale businesses.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition shadow-lg shadow-blue-600/25 text-lg"
          >
            Sign In
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-20 border-t border-slate-100 dark:border-slate-800">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
            Everything You Need
          </h2>
          <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
            A complete inventory management system built with the Just-In-Time
            methodology at its core.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 hover:shadow-lg transition group"
              >
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition">
                  <Icon className="w-6 h-6 text-blue-600 group-hover:text-white transition" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  {f.title}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Roles Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-20 border-t border-slate-100 dark:border-slate-800">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
            Built for Every Role
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { role: 'Administrator', items: ['Full system control', 'User management', 'Reports & analytics', 'JIT configuration'], color: 'blue' },
            { role: 'Stock Maintainer', items: ['Stock in/out', 'Inventory monitoring', 'Purchase requests', 'Transaction history'], color: 'emerald' },
            { role: 'Purchasing Officer', items: ['Purchase orders', 'Supplier management', 'Restocking coordination', 'Order tracking'], color: 'amber' },
            { role: 'Supplier', items: ['View inventory status', 'Order visibility', 'Profile management', 'Notifications'], color: 'purple' },
          ].map((r) => (
            <div
              key={r.role}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6"
            >
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                {r.role}
              </h3>
              <ul className="space-y-2.5">
                {r.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm">
            <Package className="w-4 h-4" />
            JITMaster &copy; 2026 - Group IIT 12, Uva Wellassa University
          </div>
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Smart Inventory Management with JIT Approach
          </p>
        </div>
      </footer>
    </div>
  );
}
