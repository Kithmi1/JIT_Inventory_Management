import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import { toast } from 'react-hot-toast';
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Banknote, QrCode, X, Check, Package, Scale } from 'lucide-react';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import Layout from '../../components/Layout';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import api from '../../lib/api';

export default function POSCheckout() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showPayment, setShowPayment] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(null);
  const [weightInput, setWeightInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [cardRef, setCardRef] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const searchRef = useRef(null);

  useEffect(() => {
    api.get('/products?limit=500').then((r) => setProducts((r.data?.data || r.data)?.products || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (search.trim().length > 0) {
      const q = search.toLowerCase();
      const results = products.filter((p) => p.isActive && (
        p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode && p.barcode.toLowerCase().includes(q))
      )).slice(0, 8);

      if (results.length === 1 && (results[0].sku.toLowerCase() === q || results[0].barcode?.toLowerCase() === q)) {
        handleProductSelect(results[0]);
        setSearch('');
        setSearchResults([]);
      } else {
        setSearchResults(results);
      }
    } else {
      setSearchResults([]);
    }
  }, [search, products]);

  const handleProductSelect = useCallback((product) => {
    if (product.currentQuantity <= 0) { toast.error('Out of stock'); return; }
    if (product.soldByWeight) {
      setShowWeightModal(product);
      setWeightInput('');
    } else {
      addToCart(product, 1);
    }
    setSearch('');
    setSearchResults([]);
  }, []);

  const confirmWeight = () => {
    const weight = parseFloat(weightInput);
    if (!weight || weight <= 0) { toast.error('Enter a valid weight'); return; }
    if (weight > showWeightModal.currentQuantity) {
      toast.error(`Max available: ${showWeightModal.currentQuantity} ${showWeightModal.unit}`);
      return;
    }
    addToCart(showWeightModal, weight);
    setShowWeightModal(null);
    setWeightInput('');
    searchRef.current?.focus();
  };

  const addToCart = useCallback((product, qty) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product._id);
      if (existing) {
        const newQty = product.soldByWeight ? existing.quantity + qty : existing.quantity + 1;
        if (newQty > product.currentQuantity) {
          toast.error(`Max stock: ${product.currentQuantity} ${product.unit}`);
          return prev;
        }
        return prev.map((c) => c.productId === product._id
          ? { ...c, quantity: parseFloat(newQty.toFixed(3)), lineTotal: parseFloat((newQty * c.unitPrice - c.discount).toFixed(2)) }
          : c
        );
      }
      return [...prev, {
        productId: product._id, productName: product.name, sku: product.sku,
        quantity: qty, unitPrice: product.unitPrice, discount: 0,
        lineTotal: parseFloat((qty * product.unitPrice).toFixed(2)),
        maxStock: product.currentQuantity, unit: product.unit || 'pcs',
        soldByWeight: product.soldByWeight || false,
      }];
    });
    if (!product.soldByWeight) {
      searchRef.current?.focus();
    }
  }, []);

  const updateQty = (productId, qty) => {
    const item = cart.find((c) => c.productId === productId);
    if (!item) return;
    const parsedQty = item.soldByWeight ? parseFloat(qty) : parseInt(qty);
    if (!parsedQty || parsedQty <= 0) return;
    setCart((prev) => prev.map((c) => {
      if (c.productId !== productId) return c;
      if (parsedQty > c.maxStock) { toast.error(`Max stock: ${c.maxStock} ${c.unit}`); return c; }
      return { ...c, quantity: parseFloat(parsedQty.toFixed(3)), lineTotal: parseFloat((parsedQty * c.unitPrice - c.discount).toFixed(2)) };
    }));
  };

  const removeItem = (productId) => setCart((prev) => prev.filter((c) => c.productId !== productId));
  const clearCart = () => { setCart([]); setCustomerName(''); setCustomerPhone(''); setNotes(''); };

  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0);
  const discountTotal = cart.reduce((s, c) => s + c.discount, 0);
  const grandTotal = parseFloat((subtotal - discountTotal).toFixed(2));
  const change = paymentMethod === 'cash' ? Math.max(0, (parseFloat(paidAmount) || 0) - grandTotal) : 0;

  const handlePayment = async () => {
    if (cart.length === 0) return;
    const paid = paymentMethod === 'cash' ? parseFloat(paidAmount) || 0 : grandTotal;
    if (paid < grandTotal) { toast.error('Insufficient payment'); return; }

    setProcessing(true);
    try {
      const res = await api.post('/sales', {
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity, discount: c.discount })),
        payments: [{ method: paymentMethod, amount: paid, reference: cardRef || undefined }],
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        notes: notes || undefined,
      });
      const sale = res.data?.data || res.data;
      setLastSale(sale);
      setShowPayment(false);
      clearCart();
      setPaidAmount('');
      setCardRef('');
      toast.success(`Sale completed! ${sale.invoiceNumber}`);
      api.get('/products?limit=500').then((r) => setProducts((r.data?.data || r.data)?.products || []));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Sale failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['cashier', 'admin']}>
      <Layout title="POS Checkout">
        <Head><title>JITMaster - POS Checkout</title></Head>

        <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-140px)]">
          {/* Left — Cart */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input ref={searchRef} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Scan barcode or search product..."
                autoFocus
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 text-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition" />
              {searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-20 max-h-64 overflow-y-auto">
                  {searchResults.map((p) => (
                    <button key={p._id} onClick={() => handleProductSelect(p)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-blue-50 dark:hover:bg-slate-700 transition text-left border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                      <div className="flex items-center gap-2">
                        {p.soldByWeight && <Scale className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.sku} | Stock: {p.currentQuantity} {p.unit}</p>
                        </div>
                      </div>
                      <span className="font-bold text-blue-600">Rs {p.unitPrice?.toLocaleString()}{p.soldByWeight ? `/${p.unit}` : ''}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  <ShoppingCart className="w-16 h-16 mb-3 opacity-30" />
                  <p className="text-lg font-medium">Cart is empty</p>
                  <p className="text-sm">Scan a barcode or search for products</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-700/50">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500 uppercase">Product</th>
                      <th className="px-4 py-2.5 text-center text-xs font-semibold text-slate-500 uppercase w-36">Qty</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500 uppercase">Price</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-slate-500 uppercase">Total</th>
                      <th className="px-4 py-2.5 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.productId} className="border-b border-slate-100 dark:border-slate-700/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {item.soldByWeight && <Scale className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white text-sm">{item.productName}</p>
                              <p className="text-xs text-slate-400">{item.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {item.soldByWeight ? (
                            <div className="flex items-center justify-center gap-1">
                              <input type="number" step="0.001" min="0.001" value={item.quantity}
                                onChange={(e) => updateQty(item.productId, e.target.value)}
                                className="w-20 text-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 py-1 text-sm text-slate-900 dark:text-white" />
                              <span className="text-xs text-slate-400">{item.unit}</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-1">
                              <button onClick={() => updateQty(item.productId, item.quantity - 1)} className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 transition"><Minus className="w-3.5 h-3.5" /></button>
                              <input type="number" value={item.quantity} onChange={(e) => updateQty(item.productId, e.target.value)} className="w-12 text-center rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 py-1 text-sm text-slate-900 dark:text-white" />
                              <button onClick={() => updateQty(item.productId, item.quantity + 1)} className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 transition"><Plus className="w-3.5 h-3.5" /></button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-sm text-slate-700 dark:text-slate-300">
                          Rs {item.unitPrice?.toLocaleString()}{item.soldByWeight ? <span className="text-xs text-slate-400">/{item.unit}</span> : ''}
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-semibold text-slate-900 dark:text-white">Rs {item.lineTotal?.toLocaleString()}</td>
                        <td className="px-2 py-3"><button onClick={() => removeItem(item.productId)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"><Trash2 className="w-4 h-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Right — Summary & Actions */}
          <div className="w-full lg:w-80 flex flex-col gap-3">
            {/* Customer */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Customer (Optional)</p>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Name"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white mb-2 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>

            {/* Totals */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex-1">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Items</span><span className="font-medium text-slate-900 dark:text-white">{cart.length}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-medium text-slate-900 dark:text-white">Rs {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                {discountTotal > 0 && <div className="flex justify-between"><span className="text-slate-500">Discount</span><span className="font-medium text-green-600">-Rs {discountTotal.toLocaleString()}</span></div>}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">Total</span>
                  <span className="text-2xl font-bold text-blue-600">Rs {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <button onClick={() => { if (cart.length === 0) { toast.error('Cart is empty'); return; } setShowPayment(true); setPaidAmount(String(grandTotal)); }}
              disabled={cart.length === 0}
              className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white rounded-2xl font-bold text-lg transition shadow-lg shadow-green-600/25 disabled:shadow-none flex items-center justify-center gap-2">
              <Banknote className="w-5 h-5" /> Checkout
            </button>
            <button onClick={clearCart} disabled={cart.length === 0}
              className="w-full py-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-700 dark:text-slate-200 rounded-xl font-medium transition">
              Clear Cart
            </button>
          </div>
        </div>

        {/* Weight Input Modal */}
        <Modal isOpen={!!showWeightModal} onClose={() => setShowWeightModal(null)} title="Enter Weight">
          {showWeightModal && (
            <div className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 flex items-center gap-3">
                <Scale className="w-8 h-8 text-amber-600" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{showWeightModal.name}</p>
                  <p className="text-sm text-slate-500">Rs {showWeightModal.unitPrice?.toLocaleString()} per {showWeightModal.unit} | Available: {showWeightModal.currentQuantity} {showWeightModal.unit}</p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Weight ({showWeightModal.unit})</label>
                <input type="number" step="0.001" min="0.001" max={showWeightModal.currentQuantity} value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)} autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && confirmWeight()}
                  placeholder={`e.g. 1.5 ${showWeightModal.unit}`}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-2xl font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {weightInput && parseFloat(weightInput) > 0 && (
                <p className="text-center text-lg font-semibold text-blue-600">
                  Total: Rs {(parseFloat(weightInput) * showWeightModal.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              )}
              <button onClick={confirmWeight} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition shadow-lg shadow-blue-600/25">
                Add to Cart
              </button>
            </div>
          )}
        </Modal>

        {/* Payment Modal */}
        <Modal isOpen={showPayment} onClose={() => setShowPayment(false)} title="Payment">
          <div className="space-y-4">
            <div className="text-center py-3"><p className="text-3xl font-bold text-blue-600">Rs {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p><p className="text-sm text-slate-500">Total Amount</p></div>
            <div className="grid grid-cols-3 gap-2">
              {[{ key: 'cash', icon: Banknote, label: 'Cash' }, { key: 'card', icon: CreditCard, label: 'Card' }, { key: 'qr', icon: QrCode, label: 'QR' }].map((m) => (
                <button key={m.key} onClick={() => setPaymentMethod(m.key)}
                  className={`flex flex-col items-center gap-1 py-3 rounded-xl border-2 transition ${paymentMethod === m.key ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'border-slate-200 dark:border-slate-600 text-slate-500'}`}>
                  <m.icon className="w-5 h-5" /><span className="text-xs font-medium">{m.label}</span>
                </button>
              ))}
            </div>
            {paymentMethod === 'cash' && (
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Received Amount</label>
                <input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} autoFocus
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-xl font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {change > 0 && <p className="text-center mt-2 text-lg font-bold text-green-600">Change: Rs {change.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>}
              </div>
            )}
            {paymentMethod === 'card' && (
              <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Card Reference</label>
                <input value={cardRef} onChange={(e) => setCardRef(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            )}
            <button onClick={handlePayment} disabled={processing}
              className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-xl font-bold text-lg transition shadow-lg shadow-green-600/25 flex items-center justify-center gap-2">
              <Check className="w-5 h-5" /> {processing ? 'Processing...' : 'Complete Sale'}
            </button>
          </div>
        </Modal>

        {/* Last Sale Confirmation */}
        <Modal isOpen={!!lastSale} onClose={() => setLastSale(null)} title="Sale Completed">
          {lastSale && (
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto"><Check className="w-8 h-8 text-green-600" /></div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{lastSale.invoiceNumber}</h3>
              <p className="text-2xl font-bold text-blue-600">Rs {lastSale.grandTotal?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <p className="text-sm text-slate-500">{lastSale.payments?.[0]?.method} payment</p>
              <button onClick={() => setLastSale(null)} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition">New Sale</button>
            </div>
          )}
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}
