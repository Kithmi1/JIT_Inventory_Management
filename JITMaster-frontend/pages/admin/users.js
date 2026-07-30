import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Search, Pencil, UserPlus, UserX, UserCheck } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../lib/api';

const roleLabels = { admin: 'Administrator', 'stock-maintainer': 'Stock Maintainer', 'purchasing-officer': 'Purchasing Officer', supplier: 'Supplier', cashier: 'Cashier' };
const roleColors = { admin: 'purple', 'stock-maintainer': 'info', 'purchasing-officer': 'warning', supplier: 'default', cashier: 'success' };

export default function AdminUsers() {
  const [data, setData] = useState({ users: [], total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [deactivating, setDeactivating] = useState(false);
  const limit = 10;

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search) params.set('search', search);
      const res = await api.get(`/users?${params}`);
      setData(res.data?.data || res.data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [page]);
  useEffect(() => { const t = setTimeout(() => { setPage(1); fetchData(); }, 300); return () => clearTimeout(t); }, [search]);

  const openCreate = () => { setEditing(null); reset({ firstName: '', lastName: '', email: '', password: '', role: 'stock-maintainer' }); setModalOpen(true); };
  const openEdit = (u) => { setEditing(u); reset({ firstName: u.firstName, lastName: u.lastName, email: u.email, role: u.role }); setModalOpen(true); };

  const onSubmit = async (fd) => {
    setSaving(true);
    try {
      if (editing) {
        const { password, ...updateData } = fd;
        await api.patch(`/users/${editing._id}`, updateData);
        toast.success('User updated');
      } else {
        await api.post('/users', fd);
        toast.success('User created');
      }
      setModalOpen(false); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const openDeactivate = (u) => { setDeactivateTarget(u); setDeactivateReason(''); };

  const confirmDeactivate = async () => {
    if (!deactivateReason.trim()) { toast.error('Please enter a reason'); return; }
    setDeactivating(true);
    try {
      await api.patch(`/users/${deactivateTarget._id}/deactivate`, { reason: deactivateReason.trim() });
      toast.success('User deactivated and notified by email');
      setDeactivateTarget(null); setDeactivateReason(''); fetchData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to deactivate'); }
    finally { setDeactivating(false); }
  };

  const handleActivate = async (id, name) => {
    if (!confirm(`Reactivate user "${name}"?`)) return;
    try { await api.patch(`/users/${id}/activate`); toast.success('User reactivated and notified by email'); fetchData(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed to reactivate'); }
  };

  const columns = useMemo(() => [
    { id: 'name', header: 'Name', cell: ({ row }) => <div>
      <p className="font-medium text-slate-900 dark:text-white">{row.original.firstName} {row.original.lastName}</p>
      <p className="text-xs text-slate-400">{row.original.email}</p>
    </div> },
    { accessorKey: 'role', header: 'Role', cell: ({ row }) => <Badge variant={roleColors[row.original.role]}>{roleLabels[row.original.role] || row.original.role}</Badge> },
    { accessorKey: 'isActive', header: 'Status', cell: ({ row }) => <div>
      <Badge variant={row.original.isActive ? 'success' : 'danger'}>{row.original.isActive ? 'Active' : 'Inactive'}</Badge>
      {!row.original.isActive && row.original.deactivationReason && <p className="text-xs text-slate-400 mt-1 max-w-[200px]">{row.original.deactivationReason}</p>}
    </div> },
    { id: 'actions', header: '', cell: ({ row }) => <div className="flex gap-1">
      <button onClick={() => openEdit(row.original)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"><Pencil className="w-4 h-4" /></button>
      {row.original.isActive
        ? <button onClick={() => openDeactivate(row.original)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500" title="Deactivate"><UserX className="w-4 h-4" /></button>
        : <button onClick={() => handleActivate(row.original._id, `${row.original.firstName} ${row.original.lastName}`)} className="p-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 text-green-600" title="Activate"><UserCheck className="w-4 h-4" /></button>}
    </div> },
  ], []);

  const ic = "w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition";

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <Layout title="Users">
        <PageHeader title="User Management" description="Manage system users and roles"
          action={<button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-sm transition shadow-lg shadow-blue-600/25"><UserPlus className="w-4 h-4" /> Add User</button>} />

        <div className="mb-4"><div className="relative max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..."
            className={`pl-10 pr-4 ${ic}`} /></div></div>

        <DataTable data={data.users} columns={columns} total={data.total} page={page} limit={limit} onPageChange={setPage} isLoading={loading} emptyTitle="No users" />

        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Add User'}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name *</label>
                <input {...register('firstName', { required: 'Required' })} className={ic} /></div>
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Last Name *</label>
                <input {...register('lastName', { required: 'Required' })} className={ic} /></div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email *</label>
              <input type="email" {...register('email', { required: 'Required' })} className={ic} disabled={!!editing} /></div>
            {!editing && <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password *</label>
              <input type="password" {...register('password', { required: !editing ? 'Required' : false, minLength: { value: 6, message: 'Min 6 chars' } })} placeholder="Min 6 characters" className={ic} /></div>}
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role *</label>
              <select {...register('role', { required: 'Required' })} className={ic}>
                <option value="admin">Administrator</option><option value="stock-maintainer">Stock Maintainer</option>
                <option value="purchasing-officer">Purchasing Officer</option><option value="supplier">Supplier</option>
                <option value="cashier">Cashier</option>
              </select></div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl font-medium text-sm transition">{saving ? 'Saving...' : editing ? 'Update' : 'Create'}</button>
              <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={!!deactivateTarget} onClose={() => setDeactivateTarget(null)} title="Deactivate User">
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Deactivate <strong>{deactivateTarget?.firstName} {deactivateTarget?.lastName}</strong>? They'll be notified by email with the reason below.
            </p>
            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason *</label>
              <textarea value={deactivateReason} onChange={(e) => setDeactivateReason(e.target.value)} rows={3}
                placeholder="e.g. Left the company, policy violation, role no longer needed..."
                className={ic + ' resize-none'} /></div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={confirmDeactivate} disabled={deactivating}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-medium text-sm transition">
                {deactivating ? 'Deactivating...' : 'Deactivate'}
              </button>
              <button type="button" onClick={() => setDeactivateTarget(null)} className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium text-sm transition">Cancel</button>
            </div>
          </div>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
