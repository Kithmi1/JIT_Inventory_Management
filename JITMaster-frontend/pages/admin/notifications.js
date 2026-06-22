import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import NotificationsPage from '../../components/common/NotificationsPage';

export default function AdminNotifications() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Notifications">
        <PageHeader title="Notifications" description="System alerts and updates" />
        <NotificationsPage />
      </Layout>
    </ProtectedRoute>
  );
}
