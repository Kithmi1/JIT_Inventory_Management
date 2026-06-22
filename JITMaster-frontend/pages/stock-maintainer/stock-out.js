import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { ArrowUpFromLine } from 'lucide-react';
import Layout from '../../components/Layout';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import PageHeader from '../../components/common/PageHeader';
import api from '../../lib/api';

const reasons = [
  { value: 'customer-order', label: 'Customer Order' },
  { value: 'internal-usage', label: 'Internal Usage' },
  { value: 'damaged', label: 'Damaged Product' },
  { value: 'quality-control', label: 'Quality Control' },
  { value: 'replacement', label: 'Replacement' },
  { value: 'return', label: 'Return' },
  { value: 'other', label: 'Other' },
];

export default function StockOut() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm({
    defaultValues: { productId: '', quantity: '', reason: '', date: new Date().toISOString().split('T')[0], remarks: '' },
  });

  const selectedProduct = products.find((p) => p._id === watch('productId'));

  useEffect(() => {
    api.get('/products?limit=200')
      .then((res) => setProducts((res.data?.data || res.data)?.products || []))
      .catch(() => toast.error('Failed to load products'));
  }, []);

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await api.post('/stock/out', {
        productId: data.productId,
        quantity: Number(data.quantity),
        reason: data.reason,
        date: data.date,
        remarks: data.remarks || undefined,
      });
      const result = res.data?.data || res.data;
      toast.success(`Stock out recorded! ${result.product?.name}: ${result.product?.previousQuantity} → ${result.product?.newQuantity}`);
      reset();
      api.get('/products?limit=200').then((r) => setProducts((r.data?.data || r.data)?.products || []));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record stock out');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin', 'stock-maintainer']}>
      <Layout title="Stock Out">
        <PageHeader title="Stock Out" description="Record outgoing inventory from the warehouse" />
        <div className="max-w-2xl">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-700">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                <ArrowUpFromLine className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">Remove Stock</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Fill in the details below</p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Product *</label>
                <select {...register('productId', { required: 'Please select a product' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
                  <option value="">Select a product</option>
                  {products.filter((p) => p.currentQuantity > 0).map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({p.sku}) - Available: {p.currentQuantity} {p.unit}</option>
                  ))}
                </select>
                {errors.productId && <p className="text-red-500 text-xs mt-1">{errors.productId.message}</p>}
              </div>

              {selectedProduct && (
                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div><p className="text-slate-500 dark:text-slate-400">Category</p><p className="font-medium text-slate-900 dark:text-white">{selectedProduct.category}</p></div>
                    <div><p className="text-slate-500 dark:text-slate-400">Available</p><p className="font-bold text-green-600">{selectedProduct.currentQuantity} {selectedProduct.unit}</p></div>
                    <div><p className="text-slate-500 dark:text-slate-400">Unit Price</p><p className="font-medium text-slate-900 dark:text-white">Rs {selectedProduct.unitPrice?.toLocaleString()}</p></div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Quantity *</label>
                  <input type="number" min="0.001" step={selectedProduct?.soldByWeight ? '0.001' : '1'} max={selectedProduct?.currentQuantity}
                    {...register('quantity', { required: 'Quantity is required', min: { value: 1, message: 'Minimum 1' } })}
                    placeholder="Enter quantity"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
                  {errors.quantity && <p className="text-red-500 text-xs mt-1">{errors.quantity.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Reason *</label>
                  <select {...register('reason', { required: 'Please select a reason' })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition">
                    <option value="">Select reason</option>
                    {reasons.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  {errors.reason && <p className="text-red-500 text-xs mt-1">{errors.reason.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Date *</label>
                <input type="date" {...register('date', { required: 'Date is required' })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Remarks (Optional)</label>
                <textarea {...register('remarks')} rows={3} placeholder="Any additional notes..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none" />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={loading}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-semibold transition shadow-lg shadow-red-600/25">
                  {loading ? 'Recording...' : 'Record Stock Out'}
                </button>
                <button type="button" onClick={() => reset()}
                  className="px-6 py-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl font-medium transition">
                  Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
