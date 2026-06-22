import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { User, Lock } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

export default function AdminSettings() {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const { register: regProfile, handleSubmit: hsProfile, reset: resetProfile } = useForm();
  const { register: regPwd, handleSubmit: hsPwd, reset: resetPwd } = useForm();

  useEffect(() => { if (user) resetProfile({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', department: user.department || '' }); }, [user]);

  const onProfile = async (d) => { setSaving(true); try { await api.patch('/users/profile', d); updateUser(d); toast.success('Profile updated'); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); } finally { setSaving(false); } };
  const onPassword = async (d) => {
    if (d.newPassword !== d.confirmPassword) { toast.error('Passwords do not match'); return; }
    setSaving(true); try { await api.post('/auth/change-password', { currentPassword: d.currentPassword, newPassword: d.newPassword }); toast.success('Password changed'); resetPwd(); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Settings">
        <PageHeader title="Settings" description="Manage your account" />
        <div className="flex gap-2 mb-6">
          {[{ key: 'profile', label: 'Profile', icon: User }, { key: 'password', label: 'Password', icon: Lock }].map((t) => {
            const Icon = t.icon;
            return <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition ${tab === t.key ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}><Icon className="w-4 h-4" />{t.label}</button>;
          })}
        </div>

        <div className="max-w-2xl">
          {tab === 'profile' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <form onSubmit={hsProfile(onProfile)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name</label><input {...regProfile('firstName')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Last Name</label><input {...regProfile('lastName')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label><input {...regProfile('phone')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label><input {...regProfile('department')} className={ic} /></div>
                </div>
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label><input value={user?.email || ''} disabled className={ic + ' opacity-60'} /></div>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Saving...' : 'Save Changes'}</button>
              </form>
            </div>
          )}

          {tab === 'password' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <form onSubmit={hsPwd(onPassword)} className="space-y-4">
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Current Password</label><input type="password" {...regPwd('currentPassword', { required: true })} className={ic} /></div>
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">New Password</label><input type="password" {...regPwd('newPassword', { required: true, minLength: 6 })} className={ic} /></div>
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm New Password</label><input type="password" {...regPwd('confirmPassword', { required: true })} className={ic} /></div>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Changing...' : 'Change Password'}</button>
              </form>
            </div>
          )}
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
