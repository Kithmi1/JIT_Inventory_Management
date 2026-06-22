import { useRouter } from 'next/router';
import Link from 'next/link';
import { useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardList,
  History,
  Settings,
  Users,
  Truck,
  FileText,
  BarChart3,
  Bell,
  ShoppingCart,
  PackageCheck,
  Repeat,
  Map,
  ChevronLeft,
  ChevronRight,
  LogOut,
  X,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import useAuthStore from '../store/authStore';

const menuConfig = {
  admin: [
    { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', href: '/admin/users', icon: Users },
    { label: 'Products', href: '/admin/products', icon: Package },
    { label: 'Suppliers', href: '/admin/suppliers', icon: Truck },
    { label: 'Purchase Requests', href: '/admin/purchase-requests', icon: FileText },
    { label: 'Purchase Orders', href: '/admin/purchase-orders', icon: ShoppingCart },
    { label: 'Reorder Rules', href: '/admin/reorder-rules', icon: Repeat },
    { label: 'Reorder Suggestions', href: '/admin/reorder-suggestions', icon: PackageCheck },
    { label: 'Reports', href: '/admin/reports', icon: BarChart3 },
    { label: 'Demand Heatmap', href: '/admin/demand-heatmap', icon: Map },
    { label: 'Notifications', href: '/admin/notifications', icon: Bell },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ],
  'stock-maintainer': [
    { label: 'Dashboard', href: '/stock-maintainer/dashboard', icon: LayoutDashboard },
    { label: 'Stock In', href: '/stock-maintainer/stock-in', icon: ArrowDownToLine },
    { label: 'Stock Out', href: '/stock-maintainer/stock-out', icon: ArrowUpFromLine },
    { label: 'Inventory', href: '/stock-maintainer/inventory', icon: Package },
    { label: 'History', href: '/stock-maintainer/history', icon: History },
    { label: 'Purchase Requests', href: '/stock-maintainer/purchase-requests', icon: FileText },
    { label: 'Reorder Rules', href: '/admin/reorder-rules', icon: Repeat },
    { label: 'Suppliers', href: '/stock-maintainer/suppliers', icon: Truck },
    { label: 'Notifications', href: '/stock-maintainer/notifications', icon: Bell },
    { label: 'Settings', href: '/stock-maintainer/settings', icon: Settings },
  ],
  'purchasing-officer': [
    { label: 'Dashboard', href: '/purchasing-officer/dashboard', icon: LayoutDashboard },
    { label: 'Stock Overview', href: '/purchasing-officer/stock-overview', icon: ClipboardList },
    { label: 'Purchase Requests', href: '/purchasing-officer/purchase-requests', icon: FileText },
    { label: 'Purchase Orders', href: '/purchasing-officer/purchase-orders', icon: ShoppingCart },
    { label: 'Suppliers', href: '/purchasing-officer/suppliers', icon: Truck },
    { label: 'Reorder Rules', href: '/admin/reorder-rules', icon: Repeat },
    { label: 'Restocking', href: '/purchasing-officer/restocking', icon: PackageCheck },
    { label: 'Notifications', href: '/purchasing-officer/notifications', icon: Bell },
    { label: 'Settings', href: '/purchasing-officer/settings', icon: Settings },
  ],
  supplier: [
    { label: 'Dashboard', href: '/supplier/dashboard', icon: LayoutDashboard },
    { label: 'Inventory Status', href: '/supplier/inventory-status', icon: Package },
    { label: 'Purchase Orders', href: '/supplier/purchase-orders', icon: ShoppingCart },
    { label: 'Notifications', href: '/supplier/notifications', icon: Bell },
    { label: 'Profile', href: '/supplier/profile', icon: Settings },
  ],
  cashier: [
    { label: 'POS Checkout', href: '/cashier/pos', icon: ShoppingCart },
    { label: 'Sales History', href: '/cashier/sales', icon: Receipt },
    { label: 'Returns', href: '/cashier/returns', icon: RotateCcw },
    { label: 'Dashboard', href: '/cashier/dashboard', icon: LayoutDashboard },
    { label: 'Notifications', href: '/cashier/notifications', icon: Bell },
    { label: 'Settings', href: '/cashier/settings', icon: Settings },
  ],
};

const roleLabels = {
  admin: 'Administrator',
  'stock-maintainer': 'Stock Maintainer',
  'purchasing-officer': 'Purchasing Officer',
  supplier: 'Supplier',
  cashier: 'Cashier',
};

export default function Sidebar({ mobileOpen, setMobileOpen }) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const role = user?.role || 'stock-maintainer';
  const items = menuConfig[role] || [];

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-slate-700/50">
        <Link href={`/${role}/dashboard`} className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <span className="text-xl font-bold text-white">JITMaster</span>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex w-7 h-7 rounded-lg bg-slate-700/50 items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setMobileOpen?.(false)}
          className="lg:hidden text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="px-4 py-4 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-semibold text-sm flex-shrink-0">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {roleLabels[role]}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = router.pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen?.(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-500/15 text-blue-400'
                  : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-blue-400' : ''}`} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-slate-700/50">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed top-0 left-0 h-screen bg-slate-900 dark:bg-slate-950 border-r border-slate-800 z-40 transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`lg:hidden fixed top-0 left-0 h-screen w-64 bg-slate-900 z-50 transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
