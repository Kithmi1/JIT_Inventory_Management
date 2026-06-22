import { useState, useEffect } from 'react';
import { Bell, CheckCheck, AlertTriangle, ShoppingCart, FileText, Package } from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { toast } from 'react-hot-toast';
import Badge from './Badge';
import useNotificationStore from '../../store/notificationStore';

dayjs.extend(relativeTime);

const typeIcons = {
  'low-stock': AlertTriangle,
  'out-of-stock': Package,
  'purchase-request-created': FileText,
  'purchase-request-approved': FileText,
  'purchase-request-rejected': FileText,
  'purchase-order-status': ShoppingCart,
  'reorder-suggestion': Package,
  system: Bell,
};

const typeColors = {
  'low-stock': 'text-amber-600 bg-amber-100 dark:bg-amber-900/30',
  'out-of-stock': 'text-red-600 bg-red-100 dark:bg-red-900/30',
  'purchase-request-approved': 'text-green-600 bg-green-100 dark:bg-green-900/30',
  'purchase-request-rejected': 'text-red-600 bg-red-100 dark:bg-red-900/30',
  default: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
};

export default function NotificationsPage() {
  const { notifications, total, unreadCount, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();

  useEffect(() => { fetchNotifications(); }, []);

  const handleMarkAll = async () => {
    await markAllAsRead();
    toast.success('All notifications marked as read');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">{unreadCount} unread of {total} total</p>
        {unreadCount > 0 && (
          <button onClick={handleMarkAll} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium">
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      <div className="space-y-2">
        {notifications.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-12 text-center">
            <Bell className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400">No notifications yet</p>
          </div>
        ) : notifications.map((n) => {
          const Icon = typeIcons[n.type] || Bell;
          const colorClass = typeColors[n.type] || typeColors.default;
          return (
            <div
              key={n._id}
              onClick={() => !n.isRead && markAsRead(n._id)}
              className={`bg-white dark:bg-slate-800 rounded-xl border p-4 flex items-start gap-3 cursor-pointer transition hover:shadow-sm ${
                n.isRead
                  ? 'border-slate-200 dark:border-slate-700 opacity-70'
                  : 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-900/10'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{n.title}</p>
                  {!n.isRead && <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1">{dayjs(n.createdAt).fromNow()}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
