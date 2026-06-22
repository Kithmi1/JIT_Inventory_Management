import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

export default function POSettings() {
  const { user, updateUser } = useAuthStore();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => { if (user) reset({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', department: user.department || '' }); }, [user]);

  const onSubmit = async (d) => { setSaving(true); try { await api.patch('/users/profile', d); updateUser(d); toast.success('Updated'); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); } finally { setSaving(false); } };

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['purchasing-officer']}>
      <Layout title="Settings">
        <PageHeader title="Settings" description="Manage your profile" />
        <div className="max-w-2xl bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name</label><input {...register('firstName')} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Last Name</label><input {...register('lastName')} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label><input {...register('phone')} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label><input {...register('department')} className={ic} /></div>
            </div>
            <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Saving...' : 'Save'}</button>
          </form>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
