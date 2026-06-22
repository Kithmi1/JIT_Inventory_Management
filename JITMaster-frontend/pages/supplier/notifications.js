import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import NotificationsPage from '../../components/common/NotificationsPage';

export default function SupplierNotifications() {
  return (
    <ProtectedRoute allowedRoles={['supplier']}>
      <Layout title="Notifications">
        <PageHeader title="Notifications" description="Alerts and updates" />
        <NotificationsPage />
      </Layout>
    </ProtectedRoute>
  );
}
