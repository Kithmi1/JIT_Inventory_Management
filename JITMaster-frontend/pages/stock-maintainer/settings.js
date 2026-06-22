import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { User, Lock, Bell } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import api from '../../lib/api';
import useAuthStore from '../../store/authStore';

export default function Settings() {
  const { user, updateUser } = useAuthStore();
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const { register: regP, handleSubmit: hsP, reset: resetP } = useForm();
  const { register: regPw, handleSubmit: hsPw, reset: resetPw } = useForm();

  useEffect(() => { if (user) resetP({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', department: user.department || '' }); }, [user]);

  const onProfile = async (d) => { setSaving(true); try { await api.patch('/users/profile', d); updateUser(d); toast.success('Profile updated'); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); } finally { setSaving(false); } };
  const onPassword = async (d) => {
    if (d.newPassword !== d.confirmPassword) { toast.error('Passwords do not match'); return; }
    setSaving(true); try { await api.post('/auth/change-password', { currentPassword: d.currentPassword, newPassword: d.newPassword }); toast.success('Password changed'); resetPw(); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";
  const tabs = [{ key: 'profile', label: 'Profile', icon: User }, { key: 'password', label: 'Password', icon: Lock }];

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="Settings">
        <PageHeader title="Settings" description="Manage your account" />
        <div className="flex gap-2 mb-6">
          {tabs.map((t) => { const Icon = t.icon; return <button key={t.key} onClick={() => setTab(t.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition ${tab === t.key ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}`}><Icon className="w-4 h-4" />{t.label}</button>; })}
        </div>
        <div className="max-w-2xl">
          {tab === 'profile' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-700">
                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-lg">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
                <div><p className="font-semibold text-slate-900 dark:text-white">{user?.firstName} {user?.lastName}</p><p className="text-sm text-slate-500">{user?.email}</p></div>
              </div>
              <form onSubmit={hsP(onProfile)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name</label><input {...regP('firstName')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Last Name</label><input {...regP('lastName')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label><input {...regP('phone')} className={ic} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label><input {...regP('department')} className={ic} /></div>
                </div>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Saving...' : 'Save Changes'}</button>
              </form>
            </div>
          )}
          {tab === 'password' && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <form onSubmit={hsPw(onPassword)} className="space-y-4">
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Current Password</label><input type="password" {...regPw('currentPassword', { required: true })} className={ic} /></div>
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">New Password</label><input type="password" {...regPw('newPassword', { required: true, minLength: 6 })} className={ic} /></div>
                <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm Password</label><input type="password" {...regPw('confirmPassword', { required: true })} className={ic} /></div>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Changing...' : 'Change Password'}</button>
              </form>
            </div>
          )}
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
