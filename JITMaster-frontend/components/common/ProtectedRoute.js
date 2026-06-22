import { useRouter } from 'next/router';
import { useEffect } from 'react';
import useAuthStore from '../../store/authStore';

export default function ProtectedRoute({ children, allowedRoles }) {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
      const roleRoutes = {
        admin: '/admin/dashboard',
        'stock-maintainer': '/stock-maintainer/dashboard',
        'purchasing-officer': '/purchasing-officer/dashboard',
        supplier: '/supplier/dashboard',
      };
      router.replace(roleRoutes[user.role] || '/login');
    }
  }, [isAuthenticated, isLoading, user, allowedRoles, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (allowedRoles && user?.role && !allowedRoles.includes(user.role)) {
    return null;
  }

  return children;
}
